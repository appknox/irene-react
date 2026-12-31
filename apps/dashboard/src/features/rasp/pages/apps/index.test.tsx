import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import type { ApiRaspAppRow } from '@irene/api/services/rasp';

import { buildRaspAppRow, buildRaspListedAppRow, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection, RASP_APPS_URLS } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APPS = '/dashboard/rasp/apps';

/** The eight headings, in the design's order. */
const HEADINGS = [
  akMT('rasp.apps.list.columns.platform'),
  akMT('rasp.apps.list.columns.app'),
  akMT('rasp.apps.list.columns.package'),
  akMT('rasp.apps.list.columns.protectedVia'),
  akMT('rasp.apps.list.columns.production'),
  akMT('rasp.apps.list.columns.policy'),
  akMT('rasp.apps.list.columns.detections'),
  akMT('rasp.apps.list.columns.action'),
];

const headings = () => screen.getAllByRole('columnheader').map((heading) => heading.textContent);
const appRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const cellsOf = (row: HTMLElement) => within(row).getAllByRole('cell');

const searchField = () =>
  screen.getByRole('searchbox', { name: akMT('rasp.apps.list.searchLabel') });

/** The packages on screen, top to bottom. */
const shownPackages = () => appRows().map((row) => cellsOf(row)[2].textContent);

/** Opens the list on the apps given and waits for them. */
const openApps = async (apps: ApiRaspAppRow[], search = '') => {
  mockRaspAppsSection({ apps });

  const rendered = await renderAtRoute(`${APPS}${search}`);

  await screen.findByRole('table');
  await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());

  return rendered;
};

const choose = async (filter: string, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: filter }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

/** `count` apps, each active a minute before the one ahead of it. */
const buildManyApps = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    buildRaspListedAppRow({
      lastActiveAt: new Date(Date.UTC(2026, 11, 20, 12, -index)).toISOString(),
    })
  );

describe('RaspAppsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the rows', () => {
    it('shows every value of an app, and opens its page from its name', async () => {
      const app = buildRaspListedAppRow({
        name: 'NovaPay',
        path: 'wrapped',
        policy: { version: 37, rolloutPercent: 25 },
        detections: { total: 128, days: [12, 9, 30, 21, 18, 22, 16] },
      });

      await openApps([app]);

      expect(
        screen.getByRole('heading', { level: 1, name: akMT('rasp.apps.list.title') })
      ).toBeInTheDocument();

      expect(headings()).toEqual(HEADINGS);

      const [platform, name, packageName, via, production, policy, detections, action] = cellsOf(
        appRows()[0]
      );

      expect(within(platform).getByRole('img', { name: akMT('android') })).toBeInTheDocument();

      expect(within(name).getByRole('link', { name: 'NovaPay' })).toHaveAttribute(
        'href',
        `${APPS}/${app.appId}`
      );

      expect(name.querySelector('[data-test-rasp-app-letter]')).toHaveTextContent('N');
      expect(packageName).toHaveTextContent(app.appId);
      expect(via).toHaveTextContent(akMT('rasp.apps.list.protectedVia.wrapper'));
      expect(production).toHaveTextContent(app.production?.version ?? '');
      expect(production).toHaveTextContent(akMT('rasp.apps.list.production.protected'));
      expect(policy).toHaveTextContent('v37 · 25% rollout');
      expect(detections).toHaveTextContent('128');

      expect(
        within(detections).getByRole('img', {
          name: akMT('rasp.apps.list.trend', { days: '12, 9, 30, 21, 18, 22, 16' }),
        })
      ).toBeInTheDocument();

      expect(
        within(action).getByRole('link', {
          name: akMT('rasp.apps.list.openApp', { app: 'NovaPay' }),
        })
      ).toHaveAttribute('href', `${APPS}/${app.appId}`);
    });

    it('lists the same app on two platforms twice', async () => {
      const android = buildRaspListedAppRow({ platform: 'android' });

      await openApps([android, { ...android, platform: 'ios' }]);

      expect(shownPackages()).toEqual([android.appId, android.appId]);
      expect(screen.getByRole('img', { name: akMT('iOS') })).toBeInTheDocument();
    });

    it("draws the app's icon when it has one", async () => {
      const app = buildRaspListedAppRow({ iconUrl: 'https://example.com/icon.png' });

      await openApps([app]);

      expect(appRows()[0].querySelector('img')).toHaveAttribute('src', app.iconUrl);
      expect(document.querySelector('[data-test-rasp-app-letter]')).not.toBeInTheDocument();
    });

    it('drops the rollout share once a policy has reached everyone, and shows no detections as 0', async () => {
      await openApps([
        buildRaspListedAppRow({
          policy: { version: 12, rolloutPercent: 100 },
          detections: { total: 0, days: [0, 0, 0, 0, 0, 0, 0] },
        }),
      ]);

      const cells = cellsOf(appRows()[0]);

      expect(cells[5].textContent).toBe('v12');
      expect(cells[6].querySelector('[data-test-rasp-app-detections]')).toHaveTextContent(/^0$/);
    });

    it('shows how a build stands when its version is not recorded', async () => {
      await openApps([
        buildRaspListedAppRow({ production: { version: null, status: 'license_expired' } }),
      ]);

      expect(cellsOf(appRows()[0])[4].textContent).toBe(
        akMT('rasp.apps.list.production.license_expired')
      );
    });

    it('names an app by its package and reads a dash for whatever rasp-api does not send', async () => {
      const app = buildRaspAppRow({ path: undefined, platform: 'harmony' });

      await openApps([app]);

      const cells = cellsOf(appRows()[0]);

      expect(cells[0]).toHaveTextContent('harmony');
      expect(within(cells[1]).getByRole('link', { name: app.appId })).toBeInTheDocument();

      expect(cells.slice(3, 7).map((cell) => cell.textContent)).toEqual(
        Array.from({ length: 4 }, () => akMT('rasp.common.none'))
      );
    });
  });

  describe('narrowing the list', () => {
    const wallet = buildRaspListedAppRow({
      name: 'NovaPay',
      appId: 'com.example.wallet',
      platform: 'android',
      path: 'wrapped',
      lastActiveAt: '2026-12-03T00:00:00Z',
    });

    const fleet = buildRaspListedAppRow({
      name: 'Trucks',
      appId: 'com.example.fleet',
      platform: 'ios',
      path: 'wrapped',
      lastActiveAt: '2026-12-02T00:00:00Z',
    });

    const clinic = buildRaspListedAppRow({
      name: 'Clinic',
      appId: 'com.example.health',
      platform: 'ios',
      path: 'sdk',
      lastActiveAt: '2026-12-01T00:00:00Z',
    });

    const apps = [clinic, wallet, fleet];

    it('finds an app by its name and by its package, in any letter case', async () => {
      await openApps(apps);

      await userEvent.type(searchField(), 'novaPAY');

      expect(shownPackages()).toEqual([wallet.appId]);

      await userEvent.clear(searchField());
      await userEvent.type(searchField(), 'FLEET');

      expect(shownPackages()).toEqual([fleet.appId]);
    });

    it('holds the list to both filters and the search together', async () => {
      await openApps(apps);

      await choose(akMT('rasp.apps.list.platformLabel'), akMT('ios'));
      await waitFor(() => expect(shownPackages()).toEqual([fleet.appId, clinic.appId]));

      await choose(
        akMT('rasp.apps.list.protectedViaLabel'),
        akMT('rasp.apps.list.protectedVia.sdk')
      );

      await waitFor(() => expect(shownPackages()).toEqual([clinic.appId]));

      await userEvent.type(searchField(), 'trucks');

      expect(await screen.findByText(akMT('rasp.apps.list.noResultsTitle'))).toBeInTheDocument();
    });

    it('widens the list again when a filter is set back to any', async () => {
      await openApps(apps, '?app_platform=ios');

      expect(appRows()).toHaveLength(2);

      await choose(akMT('rasp.apps.list.platformLabel'), akMT('rasp.apps.list.allPlatforms'));

      await waitFor(() => expect(appRows()).toHaveLength(3));
    });

    it('says how many of the apps are shown, and brings them all back on Clear filter', async () => {
      await openApps(apps);

      const clear = { name: akMT('rasp.apps.list.clearFilter') };

      expect(screen.queryByRole('button', clear)).not.toBeInTheDocument();

      await choose(akMT('rasp.apps.list.platformLabel'), akMT('ios'));
      await userEvent.type(searchField(), 'com.example');

      expect(await screen.findByText('Showing 2 of 3 apps')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', clear));

      await waitFor(() =>
        expect(shownPackages()).toEqual([wallet.appId, fleet.appId, clinic.appId])
      );

      expect(searchField()).toHaveValue('');
      expect(screen.queryByRole('button', clear)).not.toBeInTheDocument();
    });

    it('opens as the address left it', async () => {
      await openApps(apps, '?app_query=EXAMPLE&app_platform=ios&app_protected_via=wrapper');

      expect(searchField()).toHaveValue('EXAMPLE');
      expect(shownPackages()).toEqual([fleet.appId]);
    });

    it('keeps what narrows the list in the address', async () => {
      const { router } = await openApps(apps);

      await userEvent.type(searchField(), 'nova');
      await choose(akMT('rasp.apps.list.platformLabel'), akMT('android'));

      await waitFor(() =>
        expect(router.state.location.search).toMatchObject({
          app_query: 'nova',
          app_platform: 'android',
        })
      );
    });

    it('ignores a filter in the address that the list does not offer', async () => {
      await openApps(apps, '?app_platform=windows&app_protected_via=magic');

      expect(appRows()).toHaveLength(3);
    });

    it('empties the search when the address loses it', async () => {
      const { router } = await openApps(apps, '?app_query=nova');

      expect(appRows()).toHaveLength(1);

      await router.navigate({ to: APPS });

      await waitFor(() => expect(searchField()).toHaveValue(''));
      expect(appRows()).toHaveLength(3);
    });
  });

  describe('the pages', () => {
    it('holds twelve apps a page, last active first, and keeps the page in the address', async () => {
      const apps = buildManyApps(14);

      const { router } = await openApps([...apps].reverse());

      expect(shownPackages()).toEqual(apps.slice(0, 12).map((app) => app.appId));

      await userEvent.click(screen.getByRole('button', { name: akMT('next') }));

      await waitFor(() => expect(shownPackages()).toEqual(apps.slice(12).map((app) => app.appId)));

      expect(router.state.location.search).toMatchObject({ app_offset: 12, app_limit: 12 });
    });

    it('goes back to the first page when the search changes', async () => {
      const apps = buildManyApps(14);

      const { router } = await openApps(apps, '?app_offset=12');

      expect(appRows()).toHaveLength(2);

      await userEvent.type(searchField(), 'com.');

      await waitFor(() => expect(router.state.location.search).toMatchObject({ app_offset: 0 }));
      await waitFor(() => expect(appRows()).toHaveLength(12));
    });

    it('goes back to the first page when a filter changes', async () => {
      await openApps(buildManyApps(14), '?app_offset=12');

      await choose(akMT('rasp.apps.list.platformLabel'), akMT('android'));

      await waitFor(() => expect(appRows()).toHaveLength(12));
    });
  });

  describe('the states', () => {
    it('shows the real headings and a placeholder for every column while loading', async () => {
      mockRaspAppsSection();
      server.use(http.get(RASP_APPS_URLS.apps, () => delay('infinite')));

      await renderAtRoute(APPS);

      const status = await screen.findByRole('status');

      expect(status).toHaveTextContent(akMT('rasp.apps.list.loading'));

      expect(
        screen.getByRole('heading', { level: 1, name: akMT('rasp.apps.list.title') })
      ).toBeInTheDocument();

      expect(headings()).toEqual(HEADINGS);
      expect(appRows()).toHaveLength(5);

      for (const row of appRows()) {
        for (const cell of cellsOf(row)) {
          expect(cell.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
        }
      }
    });

    it('invites the first app while there is none, without a search, filters or pages', async () => {
      mockRaspAppsSection({ apps: [] });

      await renderAtRoute(APPS);

      expect(await screen.findByText(akMT('rasp.apps.list.emptyTitle'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.apps.list.emptyHint'))).toBeInTheDocument();
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: akMT('next') })).not.toBeInTheDocument();
    });

    it('says nothing was found, and keeps the search and the way to clear it', async () => {
      await openApps([buildRaspListedAppRow()]);

      await userEvent.type(searchField(), 'no-such-app');

      expect(screen.getByText(akMT('rasp.apps.list.noResultsTitle'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.apps.list.noResultsHint'))).toBeInTheDocument();
      expect(screen.getByText('Showing 0 of 1 app')).toBeInTheDocument();
      expect(searchField()).toHaveValue('no-such-app');
    });

    it("quotes the registry's refusal, and lists the apps on retry", async () => {
      const app = buildRaspListedAppRow();
      let refused = true;

      server.use(
        http.get(RASP_APPS_URLS.apps, () =>
          refused
            ? raspRefusal(403, 'scope_missing', 'apps:read is required')
            : HttpResponse.json({ apps: [app] })
        )
      );

      await renderAtRoute(APPS);

      expect(
        await screen.findByText('403 scope_missing apps:read is required')
      ).toBeInTheDocument();

      refused = false;
      await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

      await waitFor(() => expect(shownPackages()).toEqual([app.appId]));
    });
  });

  it('reaches the search, both filters, the sort and the app by keyboard', async () => {
    const app = buildRaspListedAppRow({ name: 'NovaPay' });

    await openApps([app]);

    searchField().focus();

    const reached: Array<string | null> = [];

    for (let step = 0; step < 5; step += 1) {
      await userEvent.tab();

      reached.push(
        document.activeElement?.getAttribute('aria-label') ??
          document.activeElement?.textContent ??
          null
      );
    }

    expect(reached).toEqual([
      akMT('rasp.apps.list.platformLabel'),
      akMT('rasp.apps.list.protectedViaLabel'),
      akMT('rasp.apps.list.sortLabel'),
      'NovaPay',
      akMT('rasp.apps.list.openApp', { app: 'NovaPay' }),
    ]);
  });
});
