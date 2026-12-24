import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import { ReadySignal } from '@/embed/ready-signal';
import { setHostDrawsTheWait } from '@/embed/screen-wait';
import { buildApiSbomComponent } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

import { Sbom } from '.';

setUpScanDetailsSession();

/** Puts the host at an address, then mounts the screen the way it does. */
function mountAt(address: string) {
  window.history.replaceState({}, '', address);

  return renderWithProviders(<Sbom />);
}

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe('the SBOM component details as a host mounts them', () => {
  const askHost = vi.fn<(address: string) => void>();

  afterEach(() => {
    setHostNavigation(undefined);
    setHostDrawsTheWait(false);
    askHost.mockReset();
    window.history.replaceState({}, '', '/');
  });

  it.each(['overview', 'vulnerabilities'] as const)(
    'opens the component the address names on its %s tab, ahead of the catch-all',
    async (tab) => {
      const page = buildComponentPage();
      const spies = mockComponentPage(page);

      setHostNavigation(askHost);
      mountAt(`${page.base}/0/${tab}`);

      expect(await element('sbom-component-title')).toHaveTextContent(page.component.name);
      expect(await element('sbom-component-tab', tab)).toHaveAttribute('aria-selected', 'true');
      expect(spies.component).toHaveBeenCalledExactlyOnceWith(String(page.component.id));
      expect(askHost).not.toHaveBeenCalled();

      await waitFor(() =>
        expect(document.title).toBe(
          `${akMT(tab)} | ${akMT('sbomModule.componentDetails')} | ${akMT('SBOM')}`
        )
      );
    }
  );

  it('replaces the bare address with the overview, reading once and asking nothing of the host', async () => {
    const parent = buildApiSbomComponent();
    const page = buildComponentPage({ parents: [parent] });
    const spies = mockComponentPage(page);
    const pushState = vi.spyOn(window.history, 'pushState');

    setHostNavigation(askHost);
    mountAt(`${page.base}/${parent.id}`);
    await element('sbom-component-page');

    expect(window.location.pathname).toBe(`${page.base}/${parent.id}/overview`);
    expect(pushState).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();

    expect(
      spies.component.mock.calls.filter(([id]) => id === String(page.component.id))
    ).toHaveLength(1);
  });

  /* irene has no such page. Unmatched, the address would send the reader to the apps list. */
  it('leaves an address below a component that has no page as it is, drawing and reading nothing', async () => {
    const page = buildComponentPage();
    const spies = mockComponentPage(page);

    setHostNavigation(askHost);
    mountAt(`${page.base}/0/unknown`);
    await wait(50);

    expect(window.location.pathname).toBe(`${page.base}/0/unknown`);
    expect(query('sbom-component-page')).toBeNull();
    expect(spies.component).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();
  });

  it('starts no read for a component the host takes', async () => {
    const user = userEvent.setup();
    const parents = [buildApiSbomComponent(), buildApiSbomComponent()];
    const page = buildComponentPage({ component: { is_dependency: true }, parents });
    const spies = mockComponentPage(page);

    setHostNavigation(askHost);
    mountAt(page.path);

    await user.click(await element('sbom-component-parent-link'));

    await waitFor(() =>
      expect(askHost).toHaveBeenCalledExactlyOnceWith(
        `${page.scan.path}/components/${parents[1].id}/0/overview`
      )
    );

    await wait(50);

    expect(window.location.pathname).toBe(page.path);
    expect(spies.component).not.toHaveBeenCalledWith(String(parents[1].id));
  });

  it('draws its own skeleton for a slow read only where the host draws none', async () => {
    const page = buildComponentPage();
    const { gate, open } = buildGate();

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component(page.component.id)), async () => {
        await gate;

        return HttpResponse.json(page.component);
      })
    );

    const { unmount } = mountAt(page.path);

    /* The router holds the pending component back for a second. */
    await waitFor(() => expect(query('sbom-component-skeleton')).not.toBeNull(), { timeout: 3000 });
    unmount();

    const onReady = vi.fn();

    setHostDrawsTheWait(true);

    renderWithProviders(
      <ReadySignal onReady={onReady}>
        <Sbom />
      </ReadySignal>
    );

    await wait(1200);

    expect(query('sbom-component-skeleton')).toBeNull();
    expect(onReady).not.toHaveBeenCalled();

    open();
    await element('sbom-component-page');
    await waitFor(() => expect(onReady).toHaveBeenCalled());
  });

  /* irene records the trail under its own name for the parent route, with the address of each step. */
  it('draws the trail irene recorded and hands its scan step to the host with the view in it', async () => {
    const user = userEvent.setup();
    const page = buildComponentPage();
    const { scan } = page;
    const scanTitle = `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${scan.lastFile.name})`;
    const pastTitle = `${akMT('sbomModule.pastSbomAnalyses')} (${scan.lastFile.name})`;
    const view = `${scan.path}?component_query=%221.10%22&view_type=list`;
    const models = [String(scan.project.id), String(scan.file.id)];

    window.sessionStorage.setItem(
      'lastBreadcrumbsState',
      JSON.stringify({
        route: 'authenticated.dashboard.sbom.component-details',
        items: [
          {
            title: akMT('sbomModule.scaBreadcrumbTitle'),
            route: 'authenticated.dashboard.sbom.apps',
            to: '/dashboard/sbom/apps',
          },
          {
            title: pastTitle,
            route: 'authenticated.dashboard.sbom.app-scans',
            models: models.slice(0, 1),
            to: `/dashboard/sbom/apps/${scan.project.id}/scans`,
          },
          {
            title: scanTitle,
            route: 'authenticated.dashboard.sbom.scan-details',
            models,
            to: view,
          },
          {
            title: akMT('sbomModule.componentDetails'),
            route: 'authenticated.dashboard.sbom.component-details.overview',
            models: [...models, String(page.component.id)],
          },
        ],
      })
    );

    mockComponentPage(page);
    setHostNavigation(askHost);
    mountAt(page.path);

    expect(await screen.findByRole('link', { name: pastTitle })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: scanTitle }));

    await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(view));
  });
});
