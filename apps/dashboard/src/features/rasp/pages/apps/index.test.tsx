import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspAppRow,
  buildRaspEventsDigest,
  buildRaspOverview,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection, RASP_APPS_URLS } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APPS = '/dashboard/rasp/apps';

/** One key figure, found by what it counts among the tiles rather than the table's headers. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const appRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

/** Opens the apps and waits for the registry to answer. */
const openApps = async () => {
  const rendered = await renderAtRoute(APPS);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.apps.title') });

  return rendered;
};

describe('RaspAppsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the header', () => {
    it('counts the apps registered in the tenant, and says how fresh they are', async () => {
      const { apps } = mockRaspAppsSection({ apps: [buildRaspAppRow(), buildRaspAppRow()] });

      await openApps();

      expect(
        await screen.findByText(akMT('rasp.apps.list.subtitle', { count: apps.length }))
      ).toBeInTheDocument();

      expect(
        screen.getByRole('heading', { level: 1, name: akMT('rasp.apps.title') })
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();
    });

    it('holds the count while the registry is read', async () => {
      mockRaspAppsSection();
      server.use(http.get(RASP_APPS_URLS.apps, () => delay('infinite')));

      await renderAtRoute(APPS);

      expect(await screen.findByText(akMT('rasp.common.ellipsis'))).toBeInTheDocument();
      expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
    });

    it('offers to protect a build to a member who may enrol', async () => {
      mockRaspAppsSection();

      const { router } = await openApps();

      await userEvent.click(
        await screen.findByRole('link', { name: akMT('rasp.apps.protect.title') })
      );

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/dashboard/rasp/apps/protect')
      );
    });

    it('offers no protect action to a member without enrollments:write', async () => {
      mockRaspMe({ scopes: ['apps:read'] });
      mockRaspAppsSection();

      await openApps();
      await screen.findByRole('table');

      expect(
        screen.queryByRole('link', { name: akMT('rasp.apps.protect.title') })
      ).not.toBeInTheDocument();
    });

    it('reads the registry, the digest and the window again on refresh', async () => {
      let reads = 0;

      mockRaspAppsSection();

      server.use(
        http.get(RASP_APPS_URLS.apps, () => {
          reads += 1;

          return HttpResponse.json({ apps: [buildRaspAppRow()] });
        })
      );

      await openApps();
      await waitFor(() => expect(reads).toBe(1));

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

      await waitFor(() => expect(reads).toBe(2));
    });
  });

  describe('the key figures', () => {
    it("counts the window's detections and installs, and leaves what nobody measures unknown", async () => {
      const { apps, overview } = mockRaspAppsSection();

      await openApps();

      await waitFor(() =>
        expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
          overview.metrics.acceptedDetections.toLocaleString('en-US')
        )
      );

      expect(tile(akMT('rasp.apps.list.registeredApps'))).toHaveTextContent(String(apps.length));

      expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
        akMT('rasp.apps.list.installsReported', { count: overview.metrics.uniqueInstalls })
      );

      expect(tile(akMT('rasp.apps.list.deniedEffects'))).toHaveTextContent(
        akMT('rasp.common.unknown')
      );

      expect(tile(akMT('rasp.apps.list.deniedEffects'))).toHaveTextContent(
        akMT('rasp.common.effectNeverClaimed')
      );

      expect(tile(akMT('rasp.apps.list.activeInstalls'))).toHaveTextContent(
        akMT('rasp.common.unknown')
      );
    });

    it('counts denied effects once the runtime reports their receipts', async () => {
      const overview = buildRaspOverview();

      mockRaspAppsSection({
        overview: { ...overview, metrics: { ...overview.metrics, observedDeniedEffects: 703 } },
      });

      await openApps();

      await waitFor(() =>
        expect(tile(akMT('rasp.apps.list.deniedEffects'))).toHaveTextContent('703')
      );

      expect(tile(akMT('rasp.apps.list.deniedEffects'))).toHaveTextContent(
        akMT('rasp.apps.list.effectsFromReceipts')
      );
    });

    it("falls back to the digest's counts when the window is refused", async () => {
      const digest = buildRaspEventsDigest();

      mockRaspAppsSection({ digest });
      server.use(http.get(RASP_APPS_URLS.overview, () => raspRefusal(403, 'scope_missing')));

      await openApps();

      await waitFor(() =>
        expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
          digest.detections24h.toLocaleString('en-US')
        )
      );

      expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
        akMT('rasp.apps.list.installsReported', { count: digest.devices24h })
      );

      expect(tile(akMT('rasp.apps.list.deniedEffects'))).toHaveTextContent(
        akMT('rasp.apps.list.effectNeedsReceipt')
      );
    });

    it('reads a dash and no installs when neither the window nor the digest answers', async () => {
      mockRaspAppsSection();

      server.use(
        http.get(RASP_APPS_URLS.overview, () => raspRefusal(403, 'scope_missing')),
        http.get(RASP_APPS_URLS.digest, () => raspRefusal(403, 'scope_missing'))
      );

      await openApps();

      await waitFor(() =>
        expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
          akMT('rasp.apps.list.installsReported', { count: 0 })
        )
      );

      expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
        akMT('rasp.common.none')
      );
    });

    it('says the detections are being counted while the window is read', async () => {
      mockRaspAppsSection();
      server.use(http.get(RASP_APPS_URLS.overview, () => delay('infinite')));

      await openApps();

      expect(tile(akMT('rasp.apps.list.detections24h'))).toHaveTextContent(
        akMT('rasp.apps.list.counting')
      );
    });

    it('leads from the quarantined installs to the quarantine', async () => {
      mockRaspAppsSection();

      await openApps();

      expect(screen.getByRole('link', { name: akMT('rasp.apps.list.cloneStory') })).toHaveAttribute(
        'href',
        '/dashboard/rasp/installs/quarantine'
      );
    });
  });

  describe('the apps table', () => {
    it("lists every app with the digest's detections and blocks, and 0 for an app it does not name", async () => {
      const [named, unnamed] = [
        buildRaspAppRow({ path: 'sdk' }),
        buildRaspAppRow({ path: 'wrapped' }),
      ];

      const count = 612;
      const blocked = 388;

      mockRaspAppsSection({
        apps: [named, unnamed],
        digest: buildRaspEventsDigest({ byApp: [{ appId: named.appId, count, blocked }] }),
      });

      await openApps();

      await waitFor(() => expect(appRows()[0]).toHaveTextContent('612'));

      const [first, second] = appRows();

      expect(within(first).getByRole('link', { name: named.appId })).toHaveAttribute(
        'href',
        `/dashboard/rasp/apps/${named.appId}`
      );

      expect(first).toHaveTextContent('388');
      expect(first.querySelector('[data-test-rasp-status-chip="ok"]')).toHaveTextContent('sdk');

      expect(
        within(second)
          .getAllByRole('cell')
          .slice(-2)
          .map((cell) => cell.textContent)
      ).toEqual(['0', '0']);

      expect(second.querySelector('[data-test-rasp-status-chip="off"]')).toHaveTextContent(
        'wrapped'
      );
    });

    it('reads an app without a recorded path as unknown', async () => {
      mockRaspAppsSection({ apps: [buildRaspAppRow({ path: undefined })] });

      await openApps();

      expect(
        await screen.findByText(akMT('rasp.common.unknown'), { selector: 'span' })
      ).toBeInTheDocument();
    });

    it('narrows the apps to those whose id contains what the member typed', async () => {
      const apps = [
        buildRaspAppRow({ appId: 'com.example.wallet' }),
        buildRaspAppRow({ appId: 'com.example.fleet' }),
      ];

      mockRaspAppsSection({ apps });

      await openApps();

      await userEvent.type(screen.getByLabelText(akMT('rasp.apps.list.filterLabel')), 'WALLET');

      expect(appRows()).toHaveLength(1);
      expect(appRows()[0]).toHaveTextContent('com.example.wallet');
    });

    it('narrows the apps to one platform', async () => {
      const android = buildRaspAppRow({ platform: 'android' });
      const ios = buildRaspAppRow({ platform: 'ios' });

      mockRaspAppsSection({ apps: [android, ios] });

      await openApps();

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.apps.list.platformLabel') })
      );

      await userEvent.click(await screen.findByRole('option', { name: 'ios' }));

      expect(appRows()).toHaveLength(1);
      expect(appRows()[0]).toHaveTextContent(ios.appId);
    });

    it('says so when no app matches the filters', async () => {
      mockRaspAppsSection();

      await openApps();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.apps.list.filterLabel')),
        'no-such-app'
      );

      expect(screen.getByText(akMT('rasp.apps.list.noMatch'))).toBeInTheDocument();
    });

    it('says how an app appears while the tenant has none', async () => {
      mockRaspAppsSection({ apps: [] });

      await openApps();

      expect(await screen.findByText(akMT('rasp.apps.list.emptyTitle'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.apps.list.emptyHint'))).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it("quotes the registry's refusal, and reads it again on retry", async () => {
      mockRaspAppsSection();

      let refused = true;

      server.use(
        http.get(RASP_APPS_URLS.apps, () =>
          refused
            ? raspRefusal(403, 'scope_missing', 'apps:read is required')
            : HttpResponse.json({ apps: [buildRaspAppRow()] })
        )
      );

      await renderAtRoute(APPS);

      expect(
        await screen.findByText('403 scope_missing apps:read is required')
      ).toBeInTheDocument();

      refused = false;
      await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

      expect(await screen.findByRole('table')).toBeInTheDocument();
    });
  });
});
