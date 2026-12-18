import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  mockRaspEventsReads,
  mockRaspThreatsSection,
  RASP_THREATS_URLS,
} from '@tests/rasp/threats';

import { formatRaspCount } from '@/features/rasp';
import { RASP_EVENTS_PAGE_SIZE } from '@/features/rasp/queries/threats';
import { buildRaspAppRow, buildRaspEventsDigest, buildSession } from '@tests/factories';
import { buildRaspEventRow, buildRaspEventsPage } from '@tests/factories/rasp-threats';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const EVENTS = '/dashboard/rasp/threats';

/** The panel titled `title`, failing the test when it is not on screen. */
const panel = (title: string) => {
  const found = screen
    .getByRole('heading', { level: 2, name: title })
    .closest<HTMLElement>('[data-test-rasp-panel]');

  if (!found) {
    throw new Error(`The ${title} panel is not on screen.`);
  }

  return found;
};

const eventsPanel = () => panel(akMT('rasp.threats.events.title'));
const detailPanel = () => panel(akMT('rasp.threats.detail.title'));

const tile = (label: string) =>
  screen.getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');

/** Opens the Events tab and waits for its first page. */
const openEvents = async (path = EVENTS) => {
  const rendered = await renderAtRoute(path);

  await screen.findByRole('heading', { level: 1, name: akMT('rasp.threats.title') });

  return rendered;
};

describe('RaspThreatEventsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the header', () => {
    it('names the section and opens on the Events tab', async () => {
      mockRaspThreatsSection();

      await openEvents();

      expect(screen.getByText(akMT('rasp.threats.subtitle'))).toBeInTheDocument();

      const tabs = screen.getByRole('tablist', { name: akMT('rasp.threats.sections') });

      expect(
        within(tabs).getByRole('tab', { name: akMT('rasp.threats.tabs.events') })
      ).toHaveAttribute('aria-selected', 'true');

      expect(
        within(tabs).getByRole('tab', { name: akMT('rasp.threats.tabs.patterns') })
      ).toHaveAttribute('href', '/dashboard/rasp/threats/patterns');
    });

    it('reads the stream and the digest again on refresh', async () => {
      mockRaspThreatsSection();

      const reads = mockRaspEventsReads(() => buildRaspEventsPage());

      await openEvents();
      await waitFor(() => expect(reads).toHaveLength(1));

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

      await waitFor(() => expect(reads).toHaveLength(2));
    });
  });

  describe('the key figures', () => {
    it('shows the last day’s events and the installs that reported them', async () => {
      const { digest } = mockRaspThreatsSection({ digest: buildRaspEventsDigest() });

      await openEvents();

      await waitFor(() =>
        expect(tile(akMT('rasp.threats.events.events24h'))).toHaveTextContent(
          formatRaspCount(digest.detections24h)
        )
      );

      expect(tile(akMT('rasp.threats.events.installsAffected'))).toHaveTextContent(
        formatRaspCount(digest.devices24h)
      );
    });

    it('reads a dash, never 0, while the digest is refused', async () => {
      mockRaspThreatsSection();
      server.use(http.get(RASP_THREATS_URLS.digest, () => raspRefusal(403, 'forbidden')));

      await openEvents();

      await waitFor(() =>
        expect(tile(akMT('rasp.threats.events.events24h'))).toHaveTextContent(
          akMT('rasp.common.none')
        )
      );
    });
  });

  describe('the stream', () => {
    it('lists each event with its threat, app, install and the reaction applied on the device', async () => {
      const closed = buildRaspEventRow({ action: 'TERMINATE', providerId: 'frida-detector' });
      const monitored = buildRaspEventRow({ action: 'LOG' });

      mockRaspThreatsSection({ events: buildRaspEventsPage({ events: [closed, monitored] }) });

      await openEvents();

      const table = await within(eventsPanel()).findByRole('table');
      const rows = within(table).getAllByRole('row').slice(1);

      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveTextContent(closed.threatId);
      expect(rows[0]).toHaveTextContent(closed.appId);
      expect(rows[0]).toHaveTextContent(`${closed.osVersion} · frida-detector`);
      expect(rows[0]).toHaveTextContent(akMT('rasp.threats.reaction.closed'));
      expect(rows[1]).toHaveTextContent(akMT('rasp.threats.reaction.monitoring'));
    });

    it('reads an action the wire does not define as it was sent', async () => {
      mockRaspThreatsSection({
        events: buildRaspEventsPage({ events: [buildRaspEventRow({ action: 'QUARANTINE' })] }),
      });

      await openEvents();

      expect(await within(eventsPanel()).findByText('quarantine')).toBeInTheDocument();
    });

    it('shows the newest event’s detail, and another once it is chosen', async () => {
      const newest = buildRaspEventRow({ agreement: '2 of 2 providers', confidence: 0.97 });
      const older = buildRaspEventRow({ agreement: undefined, confidence: undefined });

      mockRaspThreatsSection({ events: buildRaspEventsPage({ events: [newest, older] }) });

      await openEvents();

      await waitFor(() => expect(detailPanel()).toHaveTextContent(newest.eventId));

      expect(detailPanel()).toHaveTextContent(
        `${newest.riskScore} / 100 · agreement: 2 of 2 providers`
      );

      expect(detailPanel()).toHaveTextContent('0.97');

      expect(detailPanel().querySelector('[data-test-rasp-event-evidence]')).toHaveTextContent(
        `"sourceId": "${newest.eventId}"`
      );

      const choose = screen.getByRole('button', { name: older.threatId });

      expect(choose).toHaveAttribute('aria-pressed', 'false');

      await userEvent.click(choose);

      expect(screen.getByRole('button', { name: older.threatId })).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      expect(detailPanel()).toHaveTextContent(older.eventId);
      expect(detailPanel()).toHaveTextContent(`${older.riskScore} / 100`);
      /* The label, not the word: faker's sample text can contain "agreement". */
      expect(detailPanel()).not.toHaveTextContent(/· agreement:/);
    });

    it('says what to do when no event matches', async () => {
      mockRaspThreatsSection({ events: buildRaspEventsPage({ events: [] }) });

      await openEvents();

      expect(await screen.findByText(akMT('rasp.threats.events.emptyTitle'))).toBeInTheDocument();

      expect(
        within(detailPanel()).getByText(akMT('rasp.threats.detail.nothingSelected'))
      ).toBeInTheDocument();
    });

    it('quotes the refusal when the stream is refused, and reads it again on retry', async () => {
      mockRaspThreatsSection();

      server.use(
        http.get(RASP_THREATS_URLS.events, () =>
          raspRefusal(403, 'missing_scope', 'events:read is required.')
        )
      );

      await openEvents();

      expect(
        await screen.findByText('403 missing_scope events:read is required.')
      ).toBeInTheDocument();

      const reads = mockRaspEventsReads(() => buildRaspEventsPage());

      await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

      await waitFor(() => expect(reads).toHaveLength(1));
    });
  });

  describe('the filters', () => {
    it('opens on the app the address names, and asks the server for its events only', async () => {
      const app = buildRaspAppRow();

      mockRaspThreatsSection({ apps: [app] });

      const reads = mockRaspEventsReads(() => buildRaspEventsPage());

      await openEvents(`${EVENTS}?app=${app.appId}`);

      await waitFor(() => expect(reads[0]?.get('app_id')).toBe(app.appId));

      expect(screen.getByRole('tab', { name: akMT('rasp.threats.tabs.events') })).toHaveAttribute(
        'aria-selected',
        'true'
      );

      expect(
        screen.getByRole('combobox', { name: akMT('rasp.threats.events.appLabel') })
      ).toHaveTextContent(`${app.appId} · ${app.platform}`);
    });

    it('offers an app the address names even when it is not enrolled', async () => {
      mockRaspThreatsSection({ apps: [] });

      await openEvents(`${EVENTS}?app=com.example.gone`);

      expect(
        screen.getByRole('combobox', { name: akMT('rasp.threats.events.appLabel') })
      ).toHaveTextContent('com.example.gone');
    });

    it('passes a drill’s threat and severity to the server, and holds the page to the severity', async () => {
      const high = buildRaspEventRow({ severity: 'high' });
      const low = buildRaspEventRow({ severity: 'low' });

      mockRaspThreatsSection();

      const reads = mockRaspEventsReads(() => buildRaspEventsPage({ events: [high, low] }));

      await openEvents(`${EVENTS}?threat=${high.threatId}&severity=high`);

      await waitFor(() => expect(reads[0]?.get('threat_id')).toBe(high.threatId));

      expect(reads[0]?.get('severity')).toBe('high');
      expect(await screen.findByRole('button', { name: high.threatId })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: low.threatId })).not.toBeInTheDocument();
    });

    it('drops a severity it does not know from the address', async () => {
      mockRaspThreatsSection();

      const reads = mockRaspEventsReads(() => buildRaspEventsPage());
      const { router } = await openEvents(`${EVENTS}?severity=catastrophic`);

      await waitFor(() => expect(reads).toHaveLength(1));

      expect(reads[0]?.has('severity')).toBe(false);
      expect(router.state.location.search).not.toHaveProperty('severity');
    });

    it('returns to the first page when a filter changes', async () => {
      mockRaspThreatsSection();

      const reads = mockRaspEventsReads(() => buildRaspEventsPage());
      const { router } = await openEvents(`${EVENTS}?cursor=abc`);

      await waitFor(() => expect(reads[0]?.get('cursor')).toBe('abc'));

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.threats.events.severityLabel') })
      );

      await userEvent.click(
        await screen.findByRole('option', { name: akMT('rasp.common.severity.critical') })
      );

      await waitFor(() => expect(router.state.location.search).toEqual({ severity: 'critical' }));
      await waitFor(() => expect(reads.at(-1)?.get('severity')).toBe('critical'));

      expect(reads.at(-1)?.has('cursor')).toBe(false);
    });

    it('clears a filter when its first choice is taken', async () => {
      const event = buildRaspEventRow();

      mockRaspThreatsSection({ events: buildRaspEventsPage({ events: [event] }) });

      const { router } = await openEvents(`${EVENTS}?threat=${event.threatId}`);

      await userEvent.click(
        await screen.findByRole('combobox', { name: akMT('rasp.threats.events.threatLabel') })
      );

      await userEvent.click(
        await screen.findByRole('option', { name: akMT('rasp.threats.events.anyThreat') })
      );

      await waitFor(() => expect(router.state.location.search).toEqual({}));
    });
  });

  describe('the pages', () => {
    it('follows the server’s cursor to the next page, and back to the first', async () => {
      mockRaspThreatsSection();

      const firstPage = buildRaspEventsPage({ nextCursor: 'next-1', totalKind: 'estimate' });

      const reads = mockRaspEventsReads((query) =>
        query.has('cursor') ? buildRaspEventsPage({ totalKind: 'estimate' }) : firstPage
      );

      const { router } = await openEvents();

      const first = await screen.findByRole('button', {
        name: akMT('rasp.threats.events.firstPage'),
      });

      expect(first).toBeDisabled();

      expect(
        screen.getByText(
          akMT('rasp.threats.events.pageCount', {
            size: RASP_EVENTS_PAGE_SIZE,
            total: formatRaspCount(firstPage.total),
          })
        )
      ).toBeInTheDocument();

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.threats.events.nextPage') })
      );

      await waitFor(() => expect(reads.at(-1)?.get('cursor')).toBe('next-1'));

      expect(
        await screen.findByRole('button', { name: akMT('rasp.threats.events.nextPage') })
      ).toBeDisabled();

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.threats.events.firstPage') })
      );

      /* The first page is cached from the first read, so it shows without another. */
      await waitFor(() => expect(router.state.location.search).toEqual({}));

      expect(
        await screen.findByRole('button', { name: akMT('rasp.threats.events.nextPage') })
      ).toBeEnabled();
    });

    it('says whether the total is exact', async () => {
      const { events } = mockRaspThreatsSection({
        events: buildRaspEventsPage({ totalKind: 'exact' }),
      });

      await openEvents();

      expect(
        await screen.findByText(
          akMT('rasp.threats.events.pageCountExact', {
            size: RASP_EVENTS_PAGE_SIZE,
            total: formatRaspCount(events.total),
          })
        )
      ).toBeInTheDocument();
    });
  });

  describe('incomplete events', () => {
    it('counts the stored events that lack a field apart, and lists their ids on request', async () => {
      const complete = buildRaspEventRow();
      const incomplete = { ...buildRaspEventRow(), threatId: '' };

      mockRaspThreatsSection();

      /* Raw JSON, since the stored rows are exactly what the type cannot describe. */
      server.use(
        http.get(RASP_THREATS_URLS.events, () =>
          HttpResponse.json({
            events: [
              complete,
              incomplete,
              { ...buildRaspEventRow(), eventId: '', riskScore: 'high' },
            ],
            total: 3,
          })
        )
      );

      await openEvents();

      const alert = await screen.findByText(akMT('rasp.threats.events.incomplete', { count: 2 }));

      expect(alert).toBeInTheDocument();

      await userEvent.click(screen.getByText(akMT('rasp.threats.events.showIncomplete')));

      expect(screen.getByText(incomplete.eventId)).toBeVisible();
      expect(screen.getByText(akMT('rasp.threats.events.idUnavailable'))).toBeVisible();
      expect(screen.getAllByRole('button', { name: complete.threatId })).toHaveLength(1);
    });
  });

  describe('a linked event', () => {
    it('shows the event the address names even when it is not on the page', async () => {
      const linked = buildRaspEventRow();

      mockRaspThreatsSection({
        event: { event: { ...linked }, theView: 'event', schemaVersion: 1 },
      });

      await openEvents(`${EVENTS}?event=${linked.eventId}`);

      await waitFor(() => expect(detailPanel()).toHaveTextContent(linked.eventId));
    });

    it('says so when the linked event lacks a field', async () => {
      mockRaspThreatsSection({
        event: { event: { eventId: 'evt_broken' }, theView: 'event', schemaVersion: 1 },
      });

      await openEvents(`${EVENTS}?event=evt_broken`);

      expect(
        await screen.findByText(akMT('rasp.threats.events.linkedIncomplete'))
      ).toBeInTheDocument();
    });

    it('quotes the refusal when the linked event cannot be read', async () => {
      mockRaspThreatsSection();

      server.use(
        http.get(RASP_THREATS_URLS.event, () =>
          raspRefusal(404, 'event_not_found', 'No such event.')
        )
      );

      await openEvents(`${EVENTS}?event=evt_missing`);

      expect(
        await screen.findByText(
          akMT('rasp.threats.events.linkedRefused', {
            refusal: 'event_not_found — No such event.',
          }),
          { exact: false }
        )
      ).toBeInTheDocument();
    });
  });

  it('explains Monitoring, which the device reports without a reaction', async () => {
    mockRaspThreatsSection();

    await openEvents();

    expect(screen.getByText(akMT('rasp.threats.events.monitoringNote'))).toBeInTheDocument();
  });

  it('reads the apps for the filter only, so their refusal leaves the stream showing', async () => {
    const event = buildRaspEventRow();

    mockRaspThreatsSection({ events: buildRaspEventsPage({ events: [event] }) });
    server.use(http.get(RASP_THREATS_URLS.apps, () => HttpResponse.json({}, { status: 403 })));

    await openEvents();

    expect(await screen.findByRole('button', { name: event.threatId })).toBeInTheDocument();
  });
});
