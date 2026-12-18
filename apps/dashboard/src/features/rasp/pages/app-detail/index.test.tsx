import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspAppBuildRow,
  buildRaspAppBuildsPage,
  buildRaspAppOverview,
  buildRaspAppRow,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection, RASP_APPS_URLS } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APP_ID = 'com.example.wallet';
const OVERVIEW = `/dashboard/rasp/apps/${APP_ID}`;
const BUILDS = `${OVERVIEW}/builds`;

const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const panel = (title: string) =>
  screen.getByRole('heading', { level: 2, name: title }).closest('[data-test-rasp-panel]');

const tab = (name: string) => screen.getByRole('tab', { name });

/** Opens the app on one tab and waits for its header. */
const openApp = async (path = OVERVIEW) => {
  const rendered = await renderAtRoute(path);

  await screen.findByRole('heading', { level: 1, name: APP_ID });

  return rendered;
};

describe('RaspAppDetailLayout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the header', () => {
    it('names the app under its trail, with its platform and path', async () => {
      mockRaspAppsSection({
        apps: [buildRaspAppRow({ appId: APP_ID, path: 'sdk' })],
        appOverview: buildRaspAppOverview({
          app: { appId: APP_ID, platform: 'android', createdAt: null },
        }),
      });

      await openApp();

      const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

      expect(within(trail).getByRole('link', { name: akMT('rasp.apps.title') })).toHaveAttribute(
        'href',
        '/dashboard/rasp/apps'
      );

      expect(within(trail).getByText(akMT('rasp.apps.detail.tabs.overview'))).toHaveAttribute(
        'aria-current',
        'page'
      );

      expect(await screen.findByText('sdk')).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.apps.detail.subtitle'))).toBeInTheDocument();
    });

    it('takes the platform from the enrolment while the overview is refused', async () => {
      mockRaspAppsSection({
        apps: [buildRaspAppRow({ appId: APP_ID, platform: 'ios', path: undefined })],
      });

      server.use(http.get(RASP_APPS_URLS.appOverview, () => raspRefusal(404, 'app_not_found')));

      await openApp();

      expect(await screen.findByText('ios')).toBeInTheDocument();
      expect(screen.getByText('404 app_not_found')).toBeInTheDocument();
    });

    it('opens the protect flow on this app for a member who may enrol', async () => {
      mockRaspAppsSection();

      await openApp();

      expect(
        await screen.findByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') })
      ).toHaveAttribute('href', `/dashboard/rasp/apps/protect?app=${APP_ID}`);
    });

    it('offers no protect action to a member without enrollments:write', async () => {
      mockRaspMe({ scopes: ['apps:read'] });
      mockRaspAppsSection();

      await openApp();
      await screen.findByText(akMT('rasp.apps.overview.carrier'));

      expect(
        screen.queryByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') })
      ).not.toBeInTheDocument();
    });

    it('reads everything of the app again on refresh', async () => {
      let reads = 0;

      mockRaspAppsSection();

      server.use(
        http.get(RASP_APPS_URLS.appOverview, () => {
          reads += 1;

          return HttpResponse.json(buildRaspAppOverview());
        })
      );

      await openApp();
      await waitFor(() => expect(reads).toBe(1));

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

      await waitFor(() => expect(reads).toBe(2));
    });
  });

  describe('the role notice', () => {
    it('tells a member without apps:read that the page is read-only for them', async () => {
      mockRaspMe({ scopes: [] });
      mockRaspAppsSection();

      await openApp();

      expect(await screen.findByText(akMT('rasp.apps.detail.readOnly'))).toBeInTheDocument();
    });

    it('says nothing to a member who holds apps:read', async () => {
      mockRaspAppsSection();

      await openApp();
      await screen.findByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') });

      expect(screen.queryByText(akMT('rasp.apps.detail.readOnly'))).not.toBeInTheDocument();
    });
  });

  describe('the tabs', () => {
    it('lists the app sections, the open one selected', async () => {
      mockRaspAppsSection();

      await openApp();

      expect(
        screen.getByRole('tablist', { name: akMT('rasp.apps.detail.sections') })
      ).toBeInTheDocument();

      expect(tab(akMT('rasp.apps.detail.tabs.overview'))).toHaveAttribute('aria-selected', 'true');
      expect(tab(akMT('rasp.apps.detail.tabs.builds'))).toHaveAttribute('aria-selected', 'false');
    });

    it("opens the app's policy and threats in their own sections, on this app", async () => {
      mockRaspAppsSection();

      await openApp();

      expect(tab(akMT('rasp.apps.detail.tabs.policy'))).toHaveAttribute(
        'href',
        `/dashboard/rasp/policy?app=${APP_ID}`
      );

      expect(tab(akMT('rasp.apps.detail.tabs.threats'))).toHaveAttribute(
        'href',
        `/dashboard/rasp/threats?app=${APP_ID}`
      );
    });

    it('moves to the builds when the member picks the tab', async () => {
      mockRaspAppsSection();

      const { router } = await openApp();

      await userEvent.click(tab(akMT('rasp.apps.detail.tabs.builds')));

      await waitFor(() => expect(router.state.location.pathname).toBe(BUILDS));
      expect(tab(akMT('rasp.apps.detail.tabs.builds'))).toHaveAttribute('aria-selected', 'true');
    });
  });
});

describe('RaspAppOverview', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  it('joins the carrier, the window, the effects and the licence from the rows', async () => {
    const { appOverview } = mockRaspAppsSection({
      appOverview: buildRaspAppOverview({
        latestBuild: { carrier: 'wrapper', provenanceState: 'derived' },
        licence: { state: 'active', operationVerdict: 'allowed', asOf: '2026-12-18T09:14:08Z' },
      }),
    });

    await openApp();

    await waitFor(() =>
      expect(tile(akMT('rasp.apps.overview.carrier'))).toHaveTextContent('wrapper (derived)')
    );

    expect(tile(akMT('rasp.apps.overview.carrier'))).toHaveTextContent(
      akMT('rasp.apps.overview.carrierFromBuild')
    );

    expect(tile(akMT('rasp.apps.overview.detections'))).toHaveTextContent(
      akMT('rasp.apps.overview.detectionsWindow', {
        count: appOverview.metrics.uniqueInstalls,
        from: appOverview.metrics.from,
        to: appOverview.metrics.to,
      })
    );

    expect(tile(akMT('rasp.apps.overview.deniedEffects'))).toHaveTextContent(
      akMT('rasp.apps.overview.notMeasured')
    );

    expect(tile(akMT('rasp.apps.overview.licence'))).toHaveTextContent('active · allowed');

    expect(
      tile(akMT('rasp.apps.overview.licence'))?.querySelector('[data-test-rasp-status-chip="ok"]')
    ).toHaveTextContent(akMT('rasp.apps.overview.licenceAsOf', { time: '09:14:08' }));
  });

  it.each([
    ['revoked', 'denied', 'blocked'],
    ['expired', 'denied', 'blocked'],
    ['grace', 'warned', 'warned'],
  ])('mirrors a %s licence whose verdict is %s as %s', async (state, operationVerdict, status) => {
    mockRaspAppsSection({
      appOverview: buildRaspAppOverview({ licence: { state, operationVerdict } }),
    });

    await openApp();

    await waitFor(() =>
      expect(
        tile(akMT('rasp.apps.overview.licence'))?.querySelector(
          `[data-test-rasp-status-chip="${status}"]`
        )
      ).toBeInTheDocument()
    );
  });

  it('counts the denied effects the runtime reported', async () => {
    mockRaspAppsSection({
      appOverview: buildRaspAppOverview({ metrics: { observedDeniedEffects: 388 } }),
    });

    await openApp();

    await waitFor(() =>
      expect(tile(akMT('rasp.apps.overview.deniedEffects'))).toHaveTextContent('388')
    );
  });

  it('shows the latest wrap job and the signed policy devices are served', async () => {
    const { appOverview } = mockRaspAppsSection({
      appOverview: buildRaspAppOverview({
        currentPolicy: { signed: true, version: 14, rolloutPercent: 100 },
      }),
    });

    await openApp();

    await screen.findByText(akMT('rasp.apps.overview.latestBuild'));

    expect(panel(akMT('rasp.apps.overview.latestBuild'))).toHaveTextContent(
      appOverview.latestBuild?.outputSha256 ?? ''
    );

    expect(panel(akMT('rasp.apps.overview.currentPolicy'))).toHaveTextContent(
      akMT('rasp.apps.overview.policyVersion', { version: 14 })
    );

    expect(panel(akMT('rasp.apps.overview.currentPolicy'))).toHaveTextContent(
      akMT('rasp.apps.overview.signed')
    );

    expect(panel(akMT('rasp.apps.overview.currentPolicy'))).toHaveTextContent(
      akMT('rasp.apps.overview.rollout', { percent: 100 })
    );
  });

  it('marks an unsigned policy, and a wrap job with no output digest', async () => {
    mockRaspAppsSection({
      appOverview: buildRaspAppOverview({
        latestBuild: { outputSha256: null },
        currentPolicy: { signed: false },
      }),
    });

    await openApp();

    expect(await screen.findByText(akMT('rasp.apps.overview.unsigned'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.overview.noOutputDigest'))).toBeInTheDocument();
  });

  it('leaves the carrier unknown for an app with no wrap job, and says no policy is served', async () => {
    mockRaspAppsSection({
      appOverview: buildRaspAppOverview({ latestBuild: null, currentPolicy: null }),
    });

    await openApp();

    await waitFor(() =>
      expect(tile(akMT('rasp.apps.overview.carrier'))).toHaveTextContent(
        akMT('rasp.apps.overview.carrierUnknown')
      )
    );

    expect(screen.getByText(akMT('rasp.apps.overview.noBuildTitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.overview.noPolicyTitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.overview.carrierNoBuild'))).toBeInTheDocument();
  });
});

describe('RaspAppBuildsPanel', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  const buildRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

  it("lists the app's wrap jobs, each with its status, source, output, profile and time", async () => {
    const done = buildRaspAppBuildRow({
      status: 'ok',
      profileRevision: 14,
      createdAt: '2026-12-09T14:02:11Z',
    });

    const failed = buildRaspAppBuildRow({
      status: 'failed',
      sourceSha256: null,
      outputSha256: null,
      createdAt: null,
    });

    mockRaspAppsSection({ appBuilds: buildRaspAppBuildsPage({ items: [done, failed] }) });

    await openApp(BUILDS);

    await screen.findByRole('table');

    const [first, second] = buildRows();

    expect(first.querySelector('[data-test-rasp-status-chip="ok"]')).toHaveTextContent('ok');
    expect(first).toHaveTextContent(done.sourceName);
    expect(first).toHaveTextContent(done.sourceSha256 ?? '');
    expect(first).toHaveTextContent(done.outputSha256 ?? '');
    expect(first).toHaveTextContent(akMT('rasp.apps.builds.revision', { revision: 14 }));
    expect(first).toHaveTextContent('2026-12-09 14:02:11');

    expect(second.querySelector('[data-test-rasp-status-chip="blocked"]')).toHaveTextContent(
      'failed'
    );

    expect(second).toHaveTextContent(akMT('rasp.apps.builds.noDigest'));

    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        akMT('rasp.apps.detail.tabs.builds')
      )
    ).toHaveAttribute('aria-current', 'page');
  });

  it('reads the next page from the cursor the last one gave', async () => {
    const later = buildRaspAppBuildRow();
    const cursors: Array<string | null> = [];

    mockRaspAppsSection();

    server.use(
      http.get(RASP_APPS_URLS.appBuilds, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');

        cursors.push(cursor);

        return HttpResponse.json(
          cursor
            ? buildRaspAppBuildsPage({ items: [later], nextCursor: null })
            : buildRaspAppBuildsPage({ nextCursor: 'page-2' })
        );
      })
    );

    await openApp(BUILDS);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('rasp.apps.builds.nextPage') })
    );

    await waitFor(() => expect(buildRows()[0]).toHaveTextContent(later.sourceName));
    expect(cursors).toEqual([null, 'page-2']);

    expect(
      screen.queryByRole('button', { name: akMT('rasp.apps.builds.nextPage') })
    ).not.toBeInTheDocument();
  });

  it('says only the wrap worker writes the list while it is empty', async () => {
    mockRaspAppsSection({ appBuilds: buildRaspAppBuildsPage({ items: [] }) });

    await openApp(BUILDS);

    expect(await screen.findByText(akMT('rasp.apps.builds.emptyTitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.builds.emptyHint'))).toBeInTheDocument();
  });

  it("quotes the list's refusal", async () => {
    mockRaspAppsSection();
    server.use(http.get(RASP_APPS_URLS.appBuilds, () => raspRefusal(403, 'scope_missing')));

    await openApp(BUILDS);

    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
  });
});
