import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspAppBuildRow,
  buildRaspAppBuildsPage,
  buildRaspAppOverview,
  buildRaspBuildRow,
  buildRaspListedAppRow,
  buildSession,
} from '@tests/factories';

import { buildRaspThreatDevice, buildRaspThreatEvent } from '@tests/factories/rasp-threats';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection, RASP_APPS_URLS, type RaspAppsScenario } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspThreatCenter, type RaspThreatsScenario } from '@tests/rasp/threats';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APP_ID = 'com.example.wallet';
const OVERVIEW = `/dashboard/rasp/apps/${APP_ID}`;
const BUILDS = `${OVERVIEW}/builds`;
const THREATS = `${OVERVIEW}/threats`;
const MEGABYTE = 1_048_576;

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(`^${name}`) });
const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

/** What is still being read; other statuses on the page are not. */
const loading = () =>
  screen
    .queryAllByRole('status', { hidden: true })
    .filter((status) => status.textContent.startsWith('Loading'));

/** Answers everything the page reads, about the app it is opened on. */
const mockApp = (apps: RaspAppsScenario = {}, threats: RaspThreatsScenario = {}) => {
  const center = mockRaspThreatCenter(threats);
  const section = mockRaspAppsSection(apps);

  return { ...section, lastRead: center.lastRead };
};

/** An overview about the app the page is opened on. */
const buildOverview = (overrides: Parameters<typeof buildRaspAppOverview>[0] = {}) =>
  buildRaspAppOverview({
    ...overrides,
    app: {
      appId: APP_ID,
      platform: 'android',
      createdAt: null,
      path: 'wrapped',
      ...overrides.app,
    },
  });

/** Opens a tab of the app and waits until nothing on it is loading. */
const open = async (path = OVERVIEW) => {
  const rendered = await renderAtRoute(path);

  await screen.findByRole('heading', { level: 1, hidden: true });
  await waitFor(() => expect(loading()).toHaveLength(0));

  return rendered;
};

const EXPIRED = {
  state: 'expired',
  operationVerdict: 'license_expired',
  endsAt: '2026-11-03T12:00:00Z',
};

beforeEach(() => {
  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe();
});

describe('RaspAppDetailLayout', () => {
  it('names the app by its package until it has a name, under its trail', async () => {
    mockApp({ appOverview: buildOverview() });

    await open();

    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(screen.getByRole('heading', { level: 1, name: APP_ID })).toBeInTheDocument();

    expect(within(trail).getByRole('link', { name: akMT('rasp.apps.list.title') })).toHaveAttribute(
      'href',
      '/dashboard/rasp/apps'
    );

    expect(await screen.findByRole('img', { name: 'Android' })).toBeInTheDocument();
  });

  it('names the app with its package beneath once the list of apps knows its name', async () => {
    const app = buildRaspListedAppRow({ appId: APP_ID, name: 'Wallet' });

    mockApp({ apps: [app], appOverview: buildOverview() });

    await open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Wallet' })).toBeInTheDocument();
    expect(screen.getByText(APP_ID)).toBeInTheDocument();
  });

  it('shows what protects the app when asked for more', async () => {
    const { appOverview } = mockApp({
      appOverview: buildOverview({
        latestBuild: { profile: 'Balanced', createdAt: '2026-12-09T14:02:11Z' },
        currentPolicy: { version: 14, rolloutPercent: 25 },
        licence: { endsAt: '2027-05-04T12:00:00Z' },
      }),
    });

    await open();

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('rasp.apps.detail.showMore') })
    );

    expect(screen.getByText(appOverview.latestBuild?.id ?? '')).toBeVisible();
    expect(screen.getByText('Balanced')).toBeVisible();
    expect(screen.getByText(akMT('rasp.apps.list.protectedVia.wrapper'))).toBeVisible();

    expect(
      screen.getByText(akMT('rasp.apps.detail.policyReach', { version: 14, percent: 25 }))
    ).toBeVisible();

    expect(
      screen.getByText(akMT('rasp.apps.detail.activeUntil', { date: '4 May 2027' }))
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.apps.detail.showLess') }));
    expect(screen.getByText('Balanced')).not.toBeVisible();
  });

  it.each([
    [{ endsAt: null }, 'Active'],
    [EXPIRED, 'Expired on 3 Nov 2026'],
    [{ ...EXPIRED, endsAt: null }, 'The license has expired.'],
    [{ state: 'suspended', operationVerdict: 'license_suspended' }, 'Not active (suspended)'],
  ])('states a licence of %o as "%s"', async (licence, text) => {
    mockApp({
      appOverview: buildOverview({ licence, latestBuild: null, currentPolicy: null }),
    });

    await open();

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('rasp.apps.detail.showMore') })
    );

    const facts = document.querySelector<HTMLElement>('[data-test-rasp-app-header]');

    expect(facts).toHaveTextContent(text);
  });

  it('opens the protect flow on this app for a member who may enrol', async () => {
    mockApp({ appOverview: buildOverview() });

    await open();

    expect(
      await screen.findByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') })
    ).toHaveAttribute('href', `/dashboard/rasp/apps/protect?app=${APP_ID}`);
  });

  it('offers no action to a member who may neither enrol nor write policies', async () => {
    mockRaspMe({ scopes: ['apps:read'] });
    mockApp({ appOverview: buildOverview() });

    await open();
    await screen.findByRole('button', { name: akMT('rasp.apps.detail.showMore') });

    expect(
      screen.queryByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') })
    ).not.toBeInTheDocument();
  });

  it('allows no new build under an expired licence, and says why', async () => {
    mockApp({ appOverview: buildOverview({ licence: EXPIRED }) });

    await open();

    const protect = await screen.findByRole('button', {
      name: akMT('rasp.apps.detail.protectNewBuild'),
    });

    expect(protect).toBeDisabled();
    expect(protect).toHaveAccessibleDescription(akMT('rasp.apps.detail.licenceExpired'));
  });

  it("changes an SDK app's protections in its policy", async () => {
    mockRaspMe({ scopes: ['apps:read', 'enrollments:write', 'policy:write'] });

    mockApp({
      appOverview: buildOverview({
        app: { appId: APP_ID, platform: null, createdAt: null, path: 'sdk' },
        latestBuild: null,
      }),
    });

    await open();

    expect(
      await screen.findByRole('link', { name: akMT('rasp.apps.detail.changeProtections') })
    ).toHaveAttribute('href', `/dashboard/rasp/apps/${APP_ID}/policy`);

    expect(
      screen.queryByRole('link', { name: akMT('rasp.apps.detail.protectNewBuild') })
    ).not.toBeInTheDocument();
  });

  it('counts the builds and the detections on their tabs', async () => {
    mockApp({ appOverview: buildOverview({ counts: { builds: 12, detections: 345 } }) });

    await open();

    await waitFor(() => expect(tab(akMT('rasp.apps.detail.tabs.builds'))).toHaveTextContent('12'));
    expect(tab(akMT('rasp.apps.detail.tabs.threats'))).toHaveTextContent('345');
    expect(tab(akMT('rasp.apps.detail.tabs.overview'))).toHaveAttribute('aria-selected', 'true');

    expect(tab(akMT('rasp.apps.detail.tabs.policy'))).toHaveAttribute(
      'href',
      `/dashboard/rasp/apps/${APP_ID}/policy`
    );
  });

  it('leaves a count of zero out', async () => {
    mockApp({ appOverview: buildOverview({ counts: { builds: 0, detections: 0 } }) });

    await open();
    await screen.findByRole('button', { name: akMT('rasp.apps.detail.showMore') });

    expect(screen.getByRole('tab', { name: 'Builds' })).toHaveTextContent(/^Builds$/);
  });
});

describe('RaspAppOverview', () => {
  it('narrows every card to the app, whatever app the address names', async () => {
    const { lastRead } = mockApp({ appOverview: buildOverview() });

    await open(`${OVERVIEW}?app=com.other&platform=ios`);

    for (const read of ['chart', 'topDetections', 'devices'] as const) {
      expect(lastRead(read)).toMatchObject({ app_id: APP_ID, range: '7d' });
      expect(lastRead(read)).not.toHaveProperty('platform');
    }

    await userEvent.click(screen.getByRole('tab', { name: akMT('rasp.threats.range.24h') }));
    await waitFor(() => expect(lastRead('chart')).toMatchObject({ app_id: APP_ID, range: '24h' }));
  });

  it("leads to the app's own lists of threats", async () => {
    mockApp(
      { appOverview: buildOverview() },
      {
        topDetections: [{ detection: 'root', severity: 'high', count: 9 }],
        devices: [buildRaspThreatDevice()],
      }
    );

    await open(`${OVERVIEW}?range=30d`);

    expect(screen.getByRole('link', { name: akMT('rasp.threats.risky.all') })).toHaveAttribute(
      'href',
      `${THREATS}?range=30d&view=devices`
    );

    const card = screen
      .getByRole('heading', { name: akMT('rasp.threats.topDetections.title') })
      .closest<HTMLElement>('[data-test-rasp-panel]');

    expect(card?.querySelector('a')).toHaveAttribute('href', `${THREATS}?range=30d&detection=root`);
  });

  it('says an expired app stopped reporting rather than draw empty charts', async () => {
    mockApp({ appOverview: buildOverview({ licence: EXPIRED }) });

    await open();

    expect(await screen.findByText(akMT('rasp.apps.overview.noTelemetry'))).toBeInTheDocument();
    expect(screen.getByText(/License expired on 3 Nov 2026\./)).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: akMT('rasp.apps.overview.goToLicensing') })
    ).toHaveAttribute('href', '/dashboard/rasp/licensing');

    expect(
      screen.queryByRole('heading', { name: akMT('rasp.threats.topDetections.title') })
    ).not.toBeInTheDocument();
  });

  it('says how far a policy still rolling out has reached', async () => {
    mockApp({ appOverview: buildOverview({ currentPolicy: { version: 7, rolloutPercent: 10 } }) });

    await open();

    expect(
      await screen.findByText(akMT('rasp.apps.overview.rollingOut', { version: 7, percent: 10 }))
    ).toBeInTheDocument();
  });

  it('says nothing of a policy that reached everyone', async () => {
    mockApp({ appOverview: buildOverview({ currentPolicy: { rolloutPercent: 100 } }) });

    await open();
    await screen.findByRole('button', { name: akMT('rasp.apps.detail.showMore') });

    expect(document.querySelector('[data-test-rasp-rollout-notice]')).not.toBeInTheDocument();
  });

  it.each([
    [3.1, 'within', '3.1 MB of 5 MB'],
    [4.5, 'close', '4.5 MB of 5 MB. Close to the budget'],
    [6, 'over', '6.0 MB of 5 MB. Over the budget'],
  ])('judges %s MB added as %s', async (added, level, said) => {
    mockApp({
      appOverview: buildOverview({
        latestBuild: { sourceBytes: 40 * MEGABYTE, outputBytes: (40 + added) * MEGABYTE },
      }),
    });

    await open();

    const meter = await screen.findByRole('meter', { name: akMT('rasp.apps.budget.addedSize') });

    expect(meter).toHaveAttribute('aria-valuetext', said);

    expect(meter.closest('[data-test-rasp-budget]')).toHaveAttribute(
      'data-test-rasp-budget',
      level
    );

    expect(screen.getByText(akMT('rasp.apps.budget.coldStartUnknown'))).toBeInTheDocument();
  });

  it('says the added size is not known once the files are gone', async () => {
    mockApp({
      appOverview: buildOverview({ latestBuild: { sourceBytes: null, outputBytes: 10 } }),
    });

    await open();

    expect(await screen.findByText(akMT('rasp.apps.budget.sizeUnknown'))).toBeInTheDocument();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
  });

  it('quotes a refusal and still draws the cards read on their own', async () => {
    mockApp();
    server.use(http.get(RASP_APPS_URLS.appOverview, () => raspRefusal(403, 'scope_missing')));

    await open();

    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: akMT('rasp.threats.topDetections.title') })
    ).toBeInTheDocument();
  });
});

describe('RaspAppBuilds', () => {
  it('lists the builds and marks the newest that did not fail', async () => {
    const failed = buildRaspAppBuildRow({ status: 'failed', profile: null });
    const good = buildRaspAppBuildRow({ status: 'warn', profile: 'Balanced' });

    mockApp({
      appOverview: buildOverview({ latestBuild: { id: good.id } }),
      appBuilds: buildRaspAppBuildsPage({ items: [failed, good], count: 2, total: 2 }),
    });

    await open(BUILDS);

    await waitFor(() => expect(rows()[1]).toHaveTextContent(akMT('rasp.apps.builds.latest')));
    expect(rows()[1]).toHaveTextContent(akMT('rasp.apps.builds.status.warn'));
    expect(rows()[1]).toHaveTextContent('Balanced');
    expect(rows()[0]).toHaveTextContent(akMT('rasp.apps.builds.status.failed'));
    expect(rows()[0]).toHaveTextContent(failed.sourceName);
    expect(rows()[0]).not.toHaveTextContent(akMT('rasp.apps.builds.latest'));
  });

  it('asks for the status and the page the address names', async () => {
    const asked: Array<Record<string, string>> = [];

    mockApp({ appOverview: buildOverview() });

    server.use(
      http.get(RASP_APPS_URLS.appBuilds, ({ request }) => {
        asked.push(Object.fromEntries(new URL(request.url).searchParams));

        return HttpResponse.json(buildRaspAppBuildsPage({ count: 30, total: 40 }));
      })
    );

    const { router } = await open(`${BUILDS}?offset=10`);

    expect(asked.at(-1)).toEqual({ limit: '10', offset: '10' });

    await userEvent.click(
      screen.getByRole('combobox', { name: akMT('rasp.apps.builds.columns.status') })
    );

    await userEvent.click(
      await screen.findByRole('option', { name: akMT('rasp.apps.builds.status.failed') })
    );

    await waitFor(() => expect(asked.at(-1)).toMatchObject({ status: 'failed', limit: '10' }));
    expect(router.state.location.search).toEqual({ status: 'failed' });
  });

  it('clears a status no build has', async () => {
    mockApp({
      appOverview: buildOverview(),
      appBuilds: buildRaspAppBuildsPage({ items: [], count: 0, total: 3 }),
    });

    const { router } = await open(`${BUILDS}?status=queued`);

    expect(screen.getByText(akMT('rasp.apps.builds.noneMatch'))).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.threats.filters.clear') }));
    await waitFor(() => expect(router.state.location.search).toEqual({}));
  });

  it('offers the first build of an app without one', async () => {
    mockApp({
      appOverview: buildOverview({ latestBuild: null }),
      appBuilds: buildRaspAppBuildsPage({ items: [], count: 0, total: 0 }),
    });

    await open(BUILDS);

    expect(screen.getByText(akMT('rasp.apps.builds.emptyTitle'))).toBeInTheDocument();

    expect(
      await screen.findByRole('link', { name: akMT('rasp.apps.builds.protectBuild') })
    ).toHaveAttribute('href', `/dashboard/rasp/apps/protect?app=${APP_ID}`);
  });

  it("says an SDK app's builds are not reported", async () => {
    mockApp({
      appOverview: buildOverview({
        app: { appId: APP_ID, platform: 'ios', createdAt: null, path: 'sdk' },
      }),
      appBuilds: buildRaspAppBuildsPage({ items: [], count: 0, total: 0 }),
    });

    await open(BUILDS);

    expect(await screen.findByText(akMT('rasp.apps.builds.sdkHint'))).toBeInTheDocument();
  });

  it("quotes the list's refusal", async () => {
    mockApp({ appOverview: buildOverview() });
    server.use(http.get(RASP_APPS_URLS.appBuilds, () => raspRefusal(403, 'scope_missing')));

    await open(BUILDS);

    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
  });
});

describe('BuildDrawer', () => {
  const drawer = () => screen.findByRole('dialog');

  it('opens a build from its row, and gives the focus back when closed', async () => {
    const row = buildRaspAppBuildRow();

    const build = buildRaspBuildRow({
      id: row.id,
      kind: 'aab',
      protectionMode: 'protective',
      profile: 'Balanced',
      profileRevision: 3,
      report: {
        warnings: ['The app is debuggable.'],
        protections: [
          { id: 'pinning', target: 'okhttp', requested: true, status: 'applied', reason: '' },
          { id: 'strings', requested: true, status: 'skipped', reason: 'No strings found.' },
          { id: 'never_asked', requested: false, status: 'skipped', reason: '' },
        ],
      },
    });

    mockApp({
      appOverview: buildOverview(),
      appBuilds: buildRaspAppBuildsPage({ items: [row] }),
      build,
    });

    const { router } = await open(BUILDS);

    const opener = screen.getByRole('button', {
      name: akMT('rasp.apps.builds.open', { id: row.id.slice(0, 8) }),
    });

    await userEvent.click(opener);

    const opened = await drawer();

    expect(await within(opened).findByText(build.id)).toBeInTheDocument();
    expect(opened).toHaveTextContent(build.actor);
    expect(opened).toHaveTextContent('AAB');
    expect(opened).toHaveTextContent('Balanced @ revision 3');
    expect(opened).toHaveTextContent('The app is debuggable.');
    expect(opened).toHaveTextContent('pinning · okhttp');
    expect(opened).toHaveTextContent('No strings found.');
    expect(opened).not.toHaveTextContent('never_asked');
    expect(router.state.location.search).toEqual({ build: row.id });

    await userEvent.click(within(opened).getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(opener).toHaveFocus());
    expect(router.state.location.search).toEqual({});
  });

  it('downloads the protected file under its name', async () => {
    const build = buildRaspBuildRow({ kind: 'apk' });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:protected');
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue();
    mockApp({ appOverview: buildOverview(), build });
    server.use(http.get(RASP_APPS_URLS.buildArtefact, () => HttpResponse.arrayBuffer()));

    await open(`${BUILDS}?build=${build.id}`);

    await userEvent.click(
      await screen.findByRole('button', {
        name: akMT('rasp.apps.builds.drawer.download', { format: 'APK' }),
      })
    );

    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(click.mock.contexts[0]).toHaveProperty('download', build.outputName);
    vi.restoreAllMocks();
  });

  it('quotes a refused download', async () => {
    const build = buildRaspBuildRow();

    mockApp({ appOverview: buildOverview(), build });
    server.use(http.get(RASP_APPS_URLS.buildArtefact, () => raspRefusal(404, 'artefact_gone')));

    await open(`${BUILDS}?build=${build.id}`);
    await userEvent.click(await screen.findByRole('button', { name: /^Download protected/ }));

    expect(await screen.findByText(/artefact_gone/)).toBeInTheDocument();
  });

  it('shows why a build failed, with nothing to download', async () => {
    const build = buildRaspBuildRow({ status: 'failed', error: 'manifest is not readable' });

    mockApp({ appOverview: buildOverview(), build });

    await open(`${BUILDS}?build=${build.id}`);

    expect(await screen.findByText(build.error)).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.apps.builds.drawer.discarded'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Download protected/ })).not.toBeInTheDocument();
  });

  it('quotes the refusal of a build that is not there', async () => {
    mockApp({ appOverview: buildOverview() });
    server.use(http.get(RASP_APPS_URLS.build, () => raspRefusal(404, 'build_not_found')));

    await open(`${BUILDS}?build=gone`);

    expect(await within(await drawer()).findByText('404 build_not_found')).toBeInTheDocument();
  });
});

describe('RaspAppThreats', () => {
  it("lists the app's events, without what only Threat Center needs", async () => {
    const event = buildRaspThreatEvent({ appId: APP_ID });
    const { lastRead } = mockApp({ appOverview: buildOverview() }, { events: [event] });

    await open(THREATS);

    expect(lastRead('events')).toMatchObject({ app_id: APP_ID, range: '7d' });
    expect(rows()).toHaveLength(1);

    expect(
      screen.queryByRole('columnheader', { name: akMT('rasp.threats.events.app') })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('combobox', { name: akMT('rasp.threats.filters.app') })
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole('combobox', { name: akMT('rasp.threats.filters.severity') })
    ).toBeInTheDocument();
  });

  it('switches to the devices from their first page', async () => {
    const device = buildRaspThreatDevice({ appId: APP_ID });

    const { lastRead } = mockApp({ appOverview: buildOverview() }, { devices: [device] });
    const { router } = await open(`${THREATS}?range=30d&offset=10`);

    await userEvent.click(screen.getByRole('tab', { name: akMT('rasp.threats.tabs.devices') }));

    await waitFor(() => expect(lastRead('devices')).toMatchObject({ app_id: APP_ID }));
    expect(router.state.location.search).toEqual({ range: '30d', view: 'devices' });
    await waitFor(() => expect(loading()).toHaveLength(0));

    expect(
      screen.queryByRole('columnheader', { name: akMT('rasp.threats.devices.app') })
    ).not.toBeInTheDocument();
  });

  it('opens a linked event without naming the app again', async () => {
    const event = buildRaspThreatEvent({ appId: APP_ID });

    mockApp({ appOverview: buildOverview() }, { events: [event] });

    await open(`${THREATS}?event=${event.id}`);

    const drawer = await screen.findByRole('dialog');

    expect(within(drawer).getByText(event.eventId)).toBeInTheDocument();
    expect(within(drawer).queryByText(APP_ID)).not.toBeInTheDocument();
  });

  it('opens a linked device', async () => {
    const device = buildRaspThreatDevice({ appId: APP_ID });

    mockApp({ appOverview: buildOverview() }, { devices: [device] });

    await open(`${THREATS}?view=devices&device=${device.id}`);

    const drawer = await screen.findByRole('dialog');

    expect(within(drawer).queryByText(APP_ID)).not.toBeInTheDocument();
  });
});
