import { faker } from '@faker-js/faker';
import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { saveTrail, type TrailCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

import {
  buildComponentPage,
  mockComponentPage,
  type ComponentPage,
} from '@tests/sbom-component-details';

import {
  buildCveAudit,
  buildCveAudits,
  idOf,
  insightsPath,
  shownId,
  trailSteps,
} from '@tests/sbom-component-insights';

import { setHostDrawsTheWait } from '@/embed/screen-wait';
import { sbomPath } from '@/features/sbom/utils/paths';
import { renderWithProviders } from '@tests/render';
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

const pageOfThree = () => buildComponentPage({ vulnerabilities: buildCveAudits(3) });

/** The address of the insights at one vulnerability. */
const insightsAt = ({ scan, component }: ComponentPage, vulnerabilityId: string) =>
  sbomPath({
    page: 'componentInsights',
    projectId: String(scan.project.id),
    fileId: String(scan.file.id),
    componentId: String(component.id),
    parentId: '0',
    vulnerabilityId,
  });

/** The address bar, without the origin. */
const address = () => `${window.location.pathname}${window.location.search}`;

const askHost = vi.fn<(address: string) => void>();

afterEach(() => {
  setHostNavigation(undefined);
  setHostDrawsTheWait(false);
  askHost.mockReset();
  window.history.replaceState({}, '', '/');
});

/** Records a trail the way irene does before it mounts the screen. */
const recordTrail = (route: string, items: TrailCrumb[]) =>
  saveTrail(`authenticated.dashboard.sbom.${route}`, items);

describe('the vulnerability in the address of the embedded insights', () => {
  it('opens at the vulnerability the address names, reading once and asking the host nothing', async () => {
    const page = pageOfThree();
    const spies = mockComponentPage(page);
    const wanted = idOf(page.vulnerabilities[1]);

    setHostNavigation(askHost);
    mountAt(insightsAt(page, wanted));

    await waitFor(() => expect(shownId()).toBe(wanted));
    expect(query('sbom-component-tab')).toBeNull();
    expect(address()).toBe(insightsAt(page, wanted));
    expect(spies.component).toHaveBeenCalledExactlyOnceWith(String(page.component.id));
    expect(askHost).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(document.title).toBe(`${akMT('sbomModule.componentInsights.title')} | ${akMT('SBOM')}`)
    );
  });

  it('replaces the address as the pager moves, with no history entry, read, scroll or request to the host', async () => {
    const user = userEvent.setup();
    const page = pageOfThree();
    const spies = mockComponentPage(page);
    const [, second, third] = page.vulnerabilities.map(idOf);

    setHostNavigation(askHost);
    mountAt(insightsAt(page, second ?? ''));
    await waitFor(() => expect(shownId()).toBe(second));

    const entries = window.history.length;
    const scrollTo = vi.spyOn(window, 'scrollTo');
    const requests = () => Object.values(spies).map((spy) => spy.mock.calls.length);
    const before = requests();

    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(shownId()).toBe(third));

    await waitFor(() => expect(address()).toBe(insightsAt(page, third ?? '')));

    /* Long enough for a loader the change would have started. */
    await wait(50);
    expect(window.history).toHaveLength(entries);
    expect(requests()).toEqual(before);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});

describe('an id that reads as JSON in the address of the embedded insights', () => {
  /* The router reads the address as JSON, where such an id is a number or a boolean. */
  it.each(['1234', 'true'])('keeps the id %s through the opening and a change', async (id) => {
    const user = userEvent.setup();
    const odd = buildCveAudit({ vulnerability_id: id });
    const page = buildComponentPage({ vulnerabilities: [buildCveAudit(), odd] });

    mockComponentPage(page);

    const { unmount } = mountAt(insightsAt(page, id));

    await waitFor(() => expect(shownId()).toBe(id));
    await user.click(await element('sbom-finding-pager-previous'));
    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));
    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(shownId()).toBe(id));
    await waitFor(() => expect(window.location.search).toContain(id));

    /* What the change wrote opens the same vulnerability again. */
    const written = address();

    unmount();
    mountAt(written);
    await waitFor(() => expect(shownId()).toBe(id));
  });
});

describe('the trail of the embedded insights', () => {
  it.each(['CVE-2024-1234', 'a b&c/d+e(f)', '1234'])(
    'asks the host for the very address of a step to the vulnerability %s, reading nothing for it',
    async (id) => {
      const user = userEvent.setup();

      const page = buildComponentPage({
        vulnerabilities: [buildCveAudit({ vulnerability_id: id })],
      });

      const spies = mockComponentPage(page);
      const models = [page.scan.project.id, page.scan.file.id, page.component.id].map(String);

      recordTrail('component-details', [
        {
          title: akMT('sbomModule.componentInsights.title'),
          route: 'authenticated.dashboard.sbom.component-insights',
          models: [...models, '0'],
          to: insightsAt(page, id),
        },
        {
          title: akMT('sbomModule.componentDetails'),
          route: 'authenticated.dashboard.sbom.component-details.overview',
          models,
        },
      ]);

      setHostNavigation(askHost);
      mountAt(page.path);
      await user.click(await element('breadcrumb-link'));

      await waitFor(() => expect(askHost).toHaveBeenCalledExactlyOnceWith(insightsAt(page, id)));
      await wait(50);

      expect(window.location.pathname).toBe(page.path);
      expect(query('sbom-insights-page')).toBeNull();
      expect(spies.component).toHaveBeenCalledTimes(1);
      expect(spies.vulnerabilityAudits).not.toHaveBeenCalled();
    }
  );

  it('draws the trail under the name irene records the page by', async () => {
    const page = pageOfThree();
    const above = faker.lorem.word();

    recordTrail('component-insights', [
      { title: above, route: 'authenticated.dashboard.sbom.app-scans', to: '/x' },
      {
        title: akMT('sbomModule.componentInsights.title'),
        route: 'authenticated.dashboard.sbom.component-insights',
      },
    ]);

    mockComponentPage(page);
    mountAt(insightsPath(page));
    await element('sbom-insights-page');

    expect(trailSteps()).toEqual([above, akMT('sbomModule.componentInsights.title')]);
  });
});

describe('the read the embedded insights wait for', () => {
  it('draws nothing of a refused component and leaves the address as it is', async () => {
    const page = pageOfThree();
    const spies = mockComponentPage(page);

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.component(page.component.id)),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    setHostNavigation(askHost);
    mountAt(insightsPath(page));
    await waitFor(() => expect(document.body).toHaveTextContent(/something went wrong/i));

    expect(query('sbom-insights-page')).toBeNull();
    expect(window.location.pathname).toBe(insightsPath(page));
    expect(spies.vulnerabilityAudits).not.toHaveBeenCalled();
    expect(askHost).not.toHaveBeenCalled();
  });

  it('draws its own skeleton for a slow read only where the host draws none', async () => {
    const page = pageOfThree();
    const { gate, open } = buildGate();

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component(page.component.id)), async () => {
        await gate;

        return HttpResponse.json(page.component);
      })
    );

    const { unmount } = mountAt(insightsPath(page));

    /* The router holds the pending component back for a second. */
    await waitFor(() => expect(query('sbom-component-skeleton')).not.toBeNull(), { timeout: 3000 });
    unmount();

    setHostDrawsTheWait(true);
    mountAt(insightsPath(page));
    await wait(1200);
    expect(query('sbom-component-skeleton')).toBeNull();

    open();
    await element('sbom-insights-page');
  });
});
