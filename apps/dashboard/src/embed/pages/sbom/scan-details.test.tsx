import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import {
  buildScan,
  element,
  lastRequest,
  listRows,
  mockScan,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { renderWithProviders } from '@tests/render';

import { Sbom } from '.';

const SCA = '/dashboard/sbom/apps';

setUpScanDetailsSession();

/** Mounts the screen the way the host does, at the scan's address. */
function mountAt(address: string) {
  window.history.replaceState({}, '', address);

  return renderWithProviders(<Sbom />);
}

describe('the SBOM scan details as a host mounts them', () => {
  const askHost = vi.fn<(address: string) => void>();

  afterEach(() => {
    setHostNavigation(undefined);
    askHost.mockReset();
    window.history.replaceState({}, '', '/');
  });

  it.each([
    { tab: 'sbom', search: '?view_type=list', isAiComponent: 'false' },
    { tab: 'aibom', search: '?is_ai_component=true', isAiComponent: 'true' },
  ])('opens the scan the address names on its $tab tab', async ({ tab, search, isAiComponent }) => {
    const scan = buildScan();
    const spies = mockScan(scan);

    mountAt(`${scan.path}${search}`);

    expect(await element('sbom-scan-package-name')).toHaveTextContent(scan.app.package_name);
    expect(await element('sbom-scan-tab', tab)).toHaveAttribute('aria-selected', 'true');

    await waitFor(() => expect(lastRequest(spies).is_ai_component).toBe(isAiComponent));

    expect(spies.file.mock.calls[0][0].url.pathname).toContain(`/${scan.file.id}`);
    expect(document.title).toBe(`${akMT('scanDetails')} | ${akMT('SBOM')}`);
  });

  it('replaces the address and keeps the pathname when a filter changes', async () => {
    const user = userEvent.setup();
    const scan = buildScan();

    mockScan(scan);
    mountAt(`${scan.path}?view_type=list`);

    const search = await element('sbom-scan-search');
    const pushState = vi.spyOn(window.history, 'pushState');
    const typed = scan.components[0].name;

    await user.type(search, typed);

    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('component_query')).toBe(typed)
    );

    expect(window.location.pathname).toBe(scan.path);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('hands the component a row opens to the host', async () => {
    const user = userEvent.setup();
    const scan = buildScan();

    setHostNavigation(askHost);
    mockScan(scan);
    mountAt(`${scan.path}?view_type=list`);

    await waitFor(() => expect(listRows()).toHaveLength(1));
    await user.click(screen.getByText(scan.components[0].name));

    expect(askHost).toHaveBeenCalledExactlyOnceWith(
      `${scan.path}/components/${scan.components[0].id}/0/overview`
    );

    expect(window.location.pathname).toBe(scan.path);
  });

  /* The trail irene records names each step by its route and records, and gives no address. */
  it('links the past analyses step irene recorded and hands it to the host', async () => {
    const user = userEvent.setup();
    const scan = buildScan();
    const pastAnalyses = `${SCA}/${scan.project.id}/scans`;
    const recordedTitle = `${akMT('sbomModule.pastSbomAnalyses')} (${scan.lastFile.name})`;

    window.sessionStorage.setItem(
      'lastBreadcrumbsState',
      JSON.stringify({
        route: 'authenticated.dashboard.sbom.scan-details',
        items: [
          {
            title: akMT('sbomModule.scaBreadcrumbTitle'),
            route: 'authenticated.dashboard.sbom.apps',
          },
          {
            title: recordedTitle,
            route: 'authenticated.dashboard.sbom.app-scans',
            models: [scan.project.id],
          },
          {
            title: akMT('sbomModule.allComponentsAndVulnerabilities'),
            route: 'authenticated.dashboard.sbom.scan-details',
            models: [scan.project.id, scan.file.id],
          },
        ],
      })
    );

    setHostNavigation(askHost);
    mockScan(scan);
    mountAt(scan.path);

    const link = await screen.findByRole('link', { name: recordedTitle });

    expect(link).toHaveAttribute('href', pastAnalyses);

    await user.click(link);

    await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(pastAnalyses));

    expect(window.location.pathname).toBe(scan.path);
  });
});
