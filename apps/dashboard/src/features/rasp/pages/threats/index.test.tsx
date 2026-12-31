import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspThreatBucket,
  buildRaspThreatDevice,
  buildRaspThreatEvent,
  buildRaspThreatHealth,
  buildRaspThreatPattern,
  buildRaspThreatSummary,
} from '@tests/factories/rasp-threats';

import { buildRaspAppRow, buildSession } from '@tests/factories';
import { buildRaspApproval } from '@tests/factories/rasp-approvals';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { RASP_INSTALLS_URLS } from '@tests/rasp/installs';
import { mockRaspThreatCenter, RASP_EVENTS_UNTIL, RASP_THREATS_URLS } from '@tests/rasp/threats';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

import { describeBucket } from './utils';

const OVERVIEW = '/dashboard/rasp/threats';
const EVENTS = `${OVERVIEW}/events`;
const DEVICES = `${OVERVIEW}/devices`;

/** The card titled `title`, failing the test when it is not on screen. */
const card = (title: string) => {
  const found = screen
    .getByRole('heading', { level: 2, name: title })
    .closest<HTMLElement>('[data-test-rasp-panel]');

  if (!found) {
    throw new Error(`The ${title} card is not on screen.`);
  }

  return found;
};

const figure = (id: string) => document.querySelector(`[data-test-rasp-figure="${id}"]`);
const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(`^${name}`) });
const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

/** The cards, lists and drawers still being read; the header's own status is not one. */
const loading = () =>
  screen
    .queryAllByRole('status', { hidden: true })
    .filter((status) => status.textContent.startsWith('Loading'));

/** Opens a tab of Threat Center and waits until nothing on it is loading. */
const open = async (path = OVERVIEW) => {
  const rendered = await renderAtRoute(path);

  /* A linked drawer is open over the page, which hides the page from roles. */
  await screen.findByRole('heading', {
    level: 1,
    name: akMT('rasp.threats.title'),
    hidden: true,
  });

  await waitFor(() => expect(loading()).toHaveLength(0));

  return rendered;
};

const choose = async (filter: string, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: filter }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

beforeEach(() => {
  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe();
});

describe('RaspThreatCenterLayout', () => {
  it('counts the events and devices on their tabs', async () => {
    mockRaspThreatCenter({ summary: buildRaspThreatSummary({ detections: 128 }), count: 34 });

    await open();

    expect(tab(akMT('rasp.threats.tabs.overview'))).toHaveAttribute('aria-selected', 'true');
    expect(tab(akMT('rasp.threats.tabs.events'))).toHaveTextContent('128');
    expect(tab(akMT('rasp.threats.tabs.devices'))).toHaveTextContent('34');
  });

  it('says a count that stopped at its limit is at least that', async () => {
    mockRaspThreatCenter({ count: 500, countIsExact: false });

    await open();

    expect(tab(akMT('rasp.threats.tabs.devices'))).toHaveTextContent('500+');
  });

  it('leaves a count out when it could not be read', async () => {
    mockRaspThreatCenter();
    server.use(http.get(RASP_THREATS_URLS.summary, () => raspRefusal(500, 'failed')));

    await open();

    expect(tab(akMT('rasp.threats.tabs.events'))).toHaveTextContent(
      new RegExp(`^${akMT('rasp.threats.tabs.events')}$`)
    );
  });

  it('carries the range and the filters from tab to tab', async () => {
    const app = buildRaspAppRow();
    const { lastRead } = mockRaspThreatCenter({ apps: [app] });
    const { router } = await open();

    await userEvent.click(screen.getByRole('tab', { name: akMT('rasp.threats.range.24h') }));
    await choose(akMT('rasp.threats.filters.app'), app.appId);
    await choose(akMT('rasp.threats.filters.platform'), akMT('android'));

    const narrowed = { range: '24h', app_id: app.appId, platform: 'android' };

    await waitFor(() => expect(lastRead('summary')).toEqual(narrowed));

    await userEvent.click(tab(akMT('rasp.threats.tabs.events')));

    await waitFor(() => expect(lastRead('events')).toEqual({ ...narrowed, limit: '10' }));
    expect(router.state.location.pathname).toBe(EVENTS);

    expect(router.state.location.search).toEqual({
      range: '24h',
      app: app.appId,
      platform: 'android',
    });
  });

  it('drops what the address may not carry', async () => {
    const { lastRead } = mockRaspThreatCenter();

    await open(`${EVENTS}?range=99y&severity=dire&limit=5000&offset=-1`);

    expect(lastRead('events')).toEqual({ range: '7d', limit: '10' });
  });

  it('reads everything on screen again on refresh', async () => {
    mockRaspThreatCenter({ summary: buildRaspThreatSummary({ detections: 11 }) });
    await open();

    mockRaspThreatCenter({ summary: buildRaspThreatSummary({ detections: 22 }) });
    await userEvent.click(screen.getByRole('button', { name: /refresh/i }));

    await waitFor(() => expect(figure('detections')).toHaveTextContent('22'));
  });
});

describe('RaspThreatOverviewPage', () => {
  it('shows the five figures, with whether each change is good news', async () => {
    mockRaspThreatCenter({
      summary: buildRaspThreatSummary({
        detections: 150,
        devicesAffected: 50,
        installsAffectedShare: 12.5,
        blockedShare: 40,
        latestPolicyShare: null,
        previous: { detections: 100, blockedShare: 30, devicesAffected: 100, newDevices: 0 },
      }),
    });

    await open();

    const change = (id: string) => figure(id)?.querySelector('[data-test-rasp-figure-change]');

    expect(change('detections')).toHaveTextContent('+50%');
    expect(change('detections')).toHaveAttribute('data-test-rasp-figure-change', 'worse');
    expect(change('devices')).toHaveAttribute('data-test-rasp-figure-change', 'better');
    expect(figure('devices')).toHaveTextContent('12.5% of active installs');
    expect(change('newDevices')).not.toBeInTheDocument();
    expect(change('blocked')).toHaveTextContent('+10 pts');
    expect(change('blocked')).toHaveAttribute('data-test-rasp-figure-change', 'better');
    expect(figure('policy')).toHaveTextContent(akMT('rasp.threats.summary.unknown'));

    expect(screen.getByText(akMT('rasp.threats.summary.changeAgainst.7d'))).toBeInTheDocument();
  });

  it('compares with nothing while there is no earlier period', async () => {
    mockRaspThreatCenter({
      summary: buildRaspThreatSummary({ previous: null, installsAffectedShare: null }),
    });

    await open();

    expect(document.querySelector('[data-test-rasp-figure-change]')).not.toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.threats.summary.changeNone'))).toBeInTheDocument();
    expect(figure('devices')).toHaveTextContent(akMT('rasp.threats.summary.devicesNoteUnknown'));
  });

  it('draws a bar per day, and says the policy published on it', async () => {
    const start = '2026-12-19T00:00:00Z';

    mockRaspThreatCenter({
      chart: {
        bucketHours: 24,
        buckets: [
          buildRaspThreatBucket({ start, critical: 3, high: 0, medium: 2, low: 0 }),
          buildRaspThreatBucket({
            start: '2026-12-20T00:00:00Z',
            critical: 0,
            high: 0,
            medium: 0,
            low: 0,
          }),
        ],
        policies: [{ appId: 'com.acme.pay', version: 7, publishedAt: '2026-12-19T08:00:00Z' }],
      },
    });

    await open();

    const [first, second] = within(card(akMT('rasp.threats.chart.title'))).getAllByRole('button');
    const { span } = describeBucket(start, 24);
    const policy = 'Policy v7 published for com.acme.pay';

    expect(first).toHaveAccessibleName(
      `${span}: 5 detections. ${akMT('rasp.common.severity.critical')} 3, ${akMT('rasp.common.severity.medium')} 2, ${policy}`
    );

    expect(first.querySelectorAll('[data-test-rasp-chart-part]')).toHaveLength(2);
    expect(first.querySelector('[data-test-rasp-chart-total]')).toHaveTextContent('5');
    expect(second).toHaveAccessibleName(/no detections$/);

    expect(document.querySelector('[data-test-rasp-chart-legend="critical"]')).toHaveTextContent(
      '3'
    );

    await userEvent.hover(first);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(policy);

    await userEvent.unhover(first);
    await userEvent.hover(second);
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('0'));
  });

  it.each([
    [1, 24],
    [24, 30],
  ])('leaves the totals off when bars of %i hours are %i', async (bucketHours, count) => {
    mockRaspThreatCenter({
      chart: {
        bucketHours,
        policies: [],
        buckets: Array.from({ length: count }, (_, at) =>
          buildRaspThreatBucket({
            start: dayjs('2026-12-01T00:00:00Z')
              .add(at * bucketHours, 'hour')
              .toISOString(),
          })
        ),
      },
    });

    await open();

    expect(document.querySelectorAll('[data-test-rasp-chart-bar]')).toHaveLength(count);
    expect(document.querySelector('[data-test-rasp-chart-total]')).not.toBeInTheDocument();
  });

  it('leads from a top detection to its events', async () => {
    mockRaspThreatCenter({
      topDetections: [
        { detection: 'instr.frida', severity: 'critical', count: 90 },
        { detection: 'net.vpn', severity: 'low', count: 9 },
      ],
    });

    const { router } = await open();
    const ranked = within(card(akMT('rasp.threats.topDetections.title')));

    expect(ranked.getAllByRole('listitem')[0]).toHaveTextContent('90');

    await userEvent.click(
      ranked.getByRole('link', { name: new RegExp(akMT('rasp.threats.detection.instr_frida')) })
    );

    await waitFor(() => expect(router.state.location.pathname).toBe(EVENTS));
    expect(router.state.location.search).toEqual({ detection: 'instr.frida' });
  });

  it('ranks the apps, or their versions when asked', async () => {
    const app = { appId: 'com.acme.pay', platform: 'android', count: 5 };

    const { lastRead } = mockRaspThreatCenter({
      topApps: [
        { ...app, appVersion: '4.2' },
        { ...app, appVersion: null },
      ],
    });

    await open();

    const topApps = () => within(card(akMT('rasp.threats.topApps.title')));

    expect(topApps().getAllByText('com.acme.pay')).toHaveLength(2);
    expect(lastRead('topApps')).toMatchObject({ by: 'app' });

    await userEvent.click(
      topApps().getByRole('tab', { name: akMT('rasp.threats.topApps.version') })
    );

    expect(await topApps().findByText('com.acme.pay 4.2')).toBeInTheDocument();
    expect(topApps().getByText('com.acme.pay, version not known')).toBeInTheDocument();
    expect(lastRead('topApps')).toMatchObject({ by: 'version' });

    await userEvent.click(topApps().getByRole('tab', { name: akMT('rasp.threats.topApps.app') }));
    expect(await topApps().findAllByText('com.acme.pay')).toHaveLength(2);
  });

  it('opens a pattern, and its events from there', async () => {
    const pattern = buildRaspThreatPattern({ detection: 'device.root', blockedShare: 75 });

    mockRaspThreatCenter({ patterns: [pattern] });

    const { router } = await open();
    const name = akMT('rasp.threats.detection.device_root');

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.threats.patterns.open', { name }) })
    );

    const drawer = within(await screen.findByRole('dialog'));

    expect(drawer.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    expect(drawer.getByText('75%')).toBeInTheDocument();
    expect(drawer.getByText(`${pattern.model} · ${pattern.osVersion}`)).toBeInTheDocument();

    await userEvent.click(
      drawer.getByRole('link', { name: akMT('rasp.threats.patterns.viewEvents') })
    );

    await waitFor(() => expect(router.state.location.pathname).toBe(EVENTS));

    expect(router.state.location.search).toEqual({
      app: pattern.appId,
      detection: pattern.detection,
    });
  });

  it('says what a pattern does not share, and when a linked one is over', async () => {
    const pattern = buildRaspThreatPattern({
      blockedShare: null,
      appVersion: null,
      model: null,
      osVersion: null,
    });

    mockRaspThreatCenter({ patterns: [pattern] });

    const { unmount } = await open(`${OVERVIEW}?pattern=${pattern.id}`);

    const drawer = within(await screen.findByRole('dialog'));

    expect(drawer.getAllByText(akMT('rasp.threats.patterns.nothingShared'))).toHaveLength(2);
    expect(drawer.getByText(akMT('rasp.threats.summary.unknown'))).toBeInTheDocument();
    unmount();

    await open(`${OVERVIEW}?pattern=over`);

    expect(await screen.findByRole('dialog')).toHaveTextContent(
      akMT('rasp.threats.patterns.empty')
    );
  });

  it('opens a risky device', async () => {
    const device = buildRaspThreatDevice({ model: null });

    mockRaspThreatCenter({ devices: [device] });

    const { router } = await open();

    await userEvent.click(
      within(card(akMT('rasp.threats.risky.title'))).getByRole('button', {
        name: new RegExp(device.installId),
      })
    );

    expect(await screen.findByRole('dialog')).toHaveTextContent(device.installId);
    expect(router.state.location.search).toEqual({ device: device.id });
  });

  it('never shows what no phone reports as a zero', async () => {
    mockRaspThreatCenter();
    await open();

    for (const id of ['started', 'policy', 'quiet']) {
      const health = card(akMT('rasp.threats.health.title'));

      expect(health.querySelector(`[data-test-rasp-figure="${id}"]`)).toHaveTextContent(
        akMT('rasp.threats.summary.unknown')
      );
    }
  });

  it('shows the health phones do report', async () => {
    mockRaspThreatCenter({
      health: buildRaspThreatHealth({
        startedCleanlyShare: 98,
        policyFetchedShare: 91,
        goneQuiet: 6,
      }),
    });

    await open();

    const health = card(akMT('rasp.threats.health.title'));

    expect(health).toHaveTextContent('98%');
    expect(health).toHaveTextContent('91%');
    expect(health).not.toHaveTextContent(akMT('rasp.threats.summary.unknown'));
  });

  it('says so in each card when nothing was detected', async () => {
    mockRaspThreatCenter({ patterns: [], devices: [] });
    await open();

    expect(screen.getByText(akMT('rasp.threats.patterns.empty'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.threats.risky.empty'))).toBeInTheDocument();
    expect(screen.getAllByText(akMT('rasp.threats.overviewEmpty.title'))).toHaveLength(2);
  });

  it('waits and fails card by card', async () => {
    mockRaspThreatCenter({ summary: buildRaspThreatSummary({ detections: 77 }) });

    server.use(
      http.get(RASP_THREATS_URLS.chart, () => raspRefusal(500, 'failed', 'the chart broke')),
      http.get(RASP_THREATS_URLS.patterns, () => delay('infinite'))
    );

    await renderAtRoute(OVERVIEW);

    const chart = await waitFor(() => card(akMT('rasp.threats.chart.title')));

    expect(await within(chart).findByRole('alert')).toBeInTheDocument();
    expect(figure('detections')).toHaveTextContent('77');
    expect(screen.getByText(akMT('rasp.threats.patterns.loading'))).toBeInTheDocument();

    mockRaspThreatCenter();
    await userEvent.click(within(chart).getByRole('button'));

    await waitFor(() => expect(within(chart).queryByRole('alert')).not.toBeInTheDocument());
    expect(chart.querySelector('[data-test-rasp-chart-bar]')).toBeInTheDocument();
  });
});

describe('RaspThreatEventsPage', () => {
  it('lists each event with its response in words', async () => {
    const event = buildRaspThreatEvent({ detection: 'instr.frida', response: 'soft_block' });
    const bare = buildRaspThreatEvent({ model: null, osVersion: null });

    mockRaspThreatCenter({ events: [event, bare] });
    await open(EVENTS);

    const [first, second] = rows();

    expect(first).toHaveTextContent(akMT('rasp.threats.detection.instr_frida'));
    expect(first).toHaveTextContent(akMT(`rasp.common.severity.${event.severity}`));
    expect(first).toHaveTextContent(event.appId);
    expect(first).toHaveTextContent(event.model ?? '');
    expect(first).toHaveTextContent(akMT('rasp.threats.response.soft_block'));
    expect(first).toHaveTextContent(dayjs(event.receivedAt).format('D MMM HH:mm'));
    expect(second).toHaveTextContent(akMT('rasp.common.none'));
  });

  it('starts over at page one when a filter changes', async () => {
    const { lastRead } = mockRaspThreatCenter({ count: 40 });
    const { router } = await open(`${EVENTS}?offset=10&until=${RASP_EVENTS_UNTIL}`);

    await choose(akMT('rasp.threats.filters.severity'), akMT('rasp.common.severity.high'));

    await waitFor(() =>
      expect(lastRead('events')).toEqual({ range: '7d', severity: 'high', limit: '10' })
    );

    expect(router.state.location.search).not.toHaveProperty('until');
  });

  it('narrows by detection and text together', async () => {
    const { lastRead } = mockRaspThreatCenter({ count: 2 });

    await open(EVENTS);

    await choose(
      akMT('rasp.threats.filters.detection'),
      akMT('rasp.threats.detection.device_root')
    );

    await userEvent.type(
      screen.getByRole('searchbox', { name: akMT('rasp.threats.filters.search') }),
      'pixel 9'
    );

    await waitFor(() =>
      expect(lastRead('events')).toMatchObject({ detection: 'device.root', search: 'pixel 9' })
    );
  });

  it('turns the page as of the moment page one was read', async () => {
    const { lastRead } = mockRaspThreatCenter({ count: 40 });

    await open(EVENTS);
    await userEvent.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() =>
      expect(lastRead('events')).toMatchObject({ offset: '10', until: RASP_EVENTS_UNTIL })
    );
  });

  it('says when only part of the events can be paged through', async () => {
    mockRaspThreatCenter({ count: 10_000, countIsExact: false });
    await open(EVENTS);

    expect(screen.getByText(akMT('rasp.threats.limited', { count: '10,000' }))).toBeInTheDocument();
  });

  it('offers to clear filters that match nothing', async () => {
    mockRaspThreatCenter({ events: [] });

    const { router } = await open(`${EVENTS}?range=24h&query=zz&severity=low`);

    expect(screen.getByText(akMT('rasp.threats.events.noneMatch'))).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.threats.filters.clear') }));

    await waitFor(() => expect(router.state.location.search).toEqual({ range: '24h' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByText(akMT('rasp.threats.nothingIn.24h'))).toBeInTheDocument();
  });

  it('says nothing was ever detected only of the longest range', async () => {
    mockRaspThreatCenter({ events: [] });
    await open(`${EVENTS}?range=30d`);

    expect(screen.getByText(akMT('rasp.threats.events.emptyTitle'))).toBeInTheDocument();
  });

  it('says why the list could not be read, and reads it again', async () => {
    mockRaspThreatCenter();

    server.use(
      http.get(RASP_THREATS_URLS.events, () => raspRefusal(500, 'failed', 'the list broke'))
    );

    await open(EVENTS);

    const alert = await screen.findByRole('alert');

    mockRaspThreatCenter();
    await userEvent.click(within(alert).getByRole('button'));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});

describe('the event drawer', () => {
  it('shows an event, moves to its device, and gives the focus back', async () => {
    const event = buildRaspThreatEvent({
      evidence: { readFrom: 'maps' },
      supportCode: 'SC-1',
      policyVersion: 12,
    });

    const other = buildRaspThreatEvent({ deviceId: event.deviceId, detection: 'screen.overlay' });
    const device = buildRaspThreatDevice({ id: event.deviceId, installId: event.installId });

    const { lastRead } = mockRaspThreatCenter({ events: [event, other], devices: [device] });

    await open(EVENTS);

    const details = within(rows()[0]).getByRole('button');

    await userEvent.click(details);

    const drawer = await screen.findByRole('dialog');

    expect(await within(drawer).findByText('read from: maps')).toBeInTheDocument();
    expect(drawer).toHaveTextContent('SC-1');
    expect(drawer).toHaveTextContent('v12');

    const others = await within(drawer).findAllByRole('listitem');

    expect(others).toHaveLength(1);
    expect(others[0]).toHaveTextContent(akMT('rasp.threats.detection.screen_overlay'));
    expect(lastRead('events')).toEqual({ range: '30d', device: event.deviceId, limit: '10' });

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('rasp.threats.drawer.viewJson') })
    );

    expect(drawer.querySelector('[data-test-rasp-event-record]')).toHaveTextContent(
      String(event.record.nonce)
    );

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('rasp.threats.drawer.viewDevice') })
    );

    expect(
      await within(drawer).findByRole('heading', { level: 2, name: device.installId })
    ).toBeInTheDocument();

    await userEvent.click(within(drawer).getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(details).toHaveFocus();
  });

  it('opens from the row too, and from a link alone', async () => {
    const event = buildRaspThreatEvent();

    mockRaspThreatCenter({ events: [event] });

    const { router, unmount } = await open(EVENTS);

    await userEvent.click(within(rows()[0]).getAllByRole('cell')[0]);
    await waitFor(() => expect(router.state.location.search).toEqual({ event: event.id }));
    unmount();

    await open(`${EVENTS}?event=${event.id}`);
    expect(await screen.findByRole('dialog')).toHaveTextContent(event.eventId);
  });

  it('says what an event did not carry', async () => {
    const event = buildRaspThreatEvent({
      evidence: {},
      policyVersion: null,
      appVersion: null,
      model: null,
      osVersion: null,
    });

    mockRaspThreatCenter({ events: [event] });
    await open(`${EVENTS}?event=${event.id}`);

    const drawer = await screen.findByRole('dialog');

    expect(
      await within(drawer).findByText(akMT('rasp.threats.drawer.noEvidence'))
    ).toBeInTheDocument();

    expect(
      await within(drawer).findByText(akMT('rasp.threats.drawer.noOtherEvents'))
    ).toBeInTheDocument();
  });

  it('says why an event could not be read', async () => {
    mockRaspThreatCenter();
    await open(`${EVENTS}?event=404404`);

    const drawer = within(await screen.findByRole('dialog'));

    expect(await drawer.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(within(drawer.getByRole('alert')).getByRole('button'));
    expect(await drawer.findByRole('alert')).toBeInTheDocument();
  });

  it("says why a device's other events could not be read", async () => {
    const device = buildRaspThreatDevice();

    mockRaspThreatCenter({ devices: [device] });
    server.use(http.get(RASP_THREATS_URLS.events, () => raspRefusal(500, 'failed')));
    await open(`${DEVICES}?device=${device.id}`);

    const drawer = within(await screen.findByRole('dialog'));
    const alert = await drawer.findByRole('alert');

    mockRaspThreatCenter({ devices: [device] });
    await userEvent.click(within(alert).getByRole('button'));

    expect(await drawer.findByRole('listitem')).toBeInTheDocument();
  });
});

describe('RaspThreatDevicesPage', () => {
  it('lists each device by risk, marking a blocked one', async () => {
    const device = buildRaspThreatDevice({ risk: 91, blocked: true, topDetection: 'net.vpn' });

    mockRaspThreatCenter({ devices: [device] });
    await open(DEVICES);

    const [row] = rows();

    expect(row).toHaveTextContent(device.installId);
    expect(row).toHaveTextContent(akMT('rasp.threats.devices.blocked'));
    expect(row).toHaveTextContent(akMT('rasp.threats.detection.net_vpn'));
    expect(row).toHaveTextContent('91');

    await userEvent.click(within(row).getByRole('button'));
    expect(await screen.findByRole('dialog')).toHaveTextContent(device.installId);
  });

  it("opens one of the device's events", async () => {
    const event = buildRaspThreatEvent();
    const device = buildRaspThreatDevice({ id: event.deviceId, sessionRisk: null });

    mockRaspThreatCenter({ events: [event], devices: [device] });

    const { router } = await open(`${DEVICES}?device=${device.id}`);
    const drawer = within(await screen.findByRole('dialog'));

    await userEvent.click(within(await drawer.findByRole('listitem')).getByRole('button'));

    expect(await drawer.findByText(event.eventId)).toBeInTheDocument();
    expect(router.state.location.search).toEqual({ event: event.id });
  });

  it.each([
    ['revoke', false, 'block'],
    ['restore', true, 'unblock'],
  ] as const)('asks for a %s, which someone else decides', async (action, blocked, label) => {
    const device = buildRaspThreatDevice({
      blocked,
      appVersion: null,
      model: null,
      osVersion: null,
    });

    const approval = buildRaspApproval();

    mockRaspMe({ scopes: ['events:read', 'installs:write'] });
    mockRaspThreatCenter({ devices: [device] });

    server.use(
      http.post(RASP_INSTALLS_URLS[action], ({ request }) =>
        request.url.includes(device.id)
          ? HttpResponse.json({ approval })
          : raspRefusal(404, 'not_found')
      )
    );

    await open(`${DEVICES}?device=${device.id}`);

    const drawer = within(await screen.findByRole('dialog'));
    const ask = await drawer.findByRole('button', { name: akMT(`rasp.threats.drawer.${label}`) });

    await userEvent.click(ask);

    expect(
      await drawer.findByText(new RegExp(akMT('rasp.installs.list.requested', { id: approval.id })))
    ).toBeInTheDocument();

    expect(ask).toBeDisabled();
  });

  it('offers no request to a member who may not make one', async () => {
    const device = buildRaspThreatDevice();

    mockRaspMe({ scopes: ['events:read'] });
    mockRaspThreatCenter({ devices: [device] });
    await open(`${DEVICES}?device=${device.id}`);

    const drawer = within(await screen.findByRole('dialog'));

    await drawer.findByText(akMT('rasp.threats.drawer.sessionRisk'));

    expect(
      drawer.queryByRole('button', { name: akMT('rasp.threats.drawer.block') })
    ).not.toBeInTheDocument();
  });
});
