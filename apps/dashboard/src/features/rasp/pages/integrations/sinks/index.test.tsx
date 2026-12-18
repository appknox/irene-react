import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspDeliveriesPage,
  buildRaspDelivery,
  buildRaspPausedSink,
  buildRaspSink,
} from '@tests/factories/rasp-integrations';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspIntegrationsSection, RASP_INTEGRATIONS_URLS } from '@tests/rasp/integrations';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const SINKS = '/dashboard/rasp/integrations';

/** A member who reads events and writes integrations. */
const WRITER = ['events:read', 'integration:write'];

/** One key figure, found by what it counts. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const sinksTable = () =>
  screen.getByRole('table', { name: akMT('rasp.integrations.sinks.tableCaption') });

/** Opens the sinks and waits for the table to answer. */
const openSinks = async () => {
  const rendered = await renderAtRoute(SINKS);

  await screen.findByRole('table', { name: akMT('rasp.integrations.sinks.tableCaption') });

  return rendered;
};

describe('RaspIntegrationsLayout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  it('heads both tabs with the section, says how fresh the sinks are, and opens on Sinks', async () => {
    mockRaspIntegrationsSection();

    await openSinks();

    expect(
      screen.getByRole('heading', { level: 1, name: akMT('rasp.integrations.title') })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.integrations.subtitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();

    const tabs = screen.getByRole('tablist', { name: akMT('rasp.integrations.sections') });

    expect(
      within(tabs).getByRole('tab', { name: akMT('rasp.integrations.tabs.sinks') })
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('moves to the reports through its tab', async () => {
    mockRaspIntegrationsSection();

    const { router } = await openSinks();

    await userEvent.click(
      screen.getByRole('tab', { name: akMT('rasp.integrations.tabs.reports') })
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard/rasp/integrations/reports')
    );
  });

  it('leads to the add-a-sink form from the header', async () => {
    mockRaspIntegrationsSection();

    const { router } = await openSinks();

    await userEvent.click(screen.getByRole('link', { name: akMT('rasp.integrations.addSink') }));

    await waitFor(() => expect(router.state.location.hash).toBe('rasp-add-sink'));
  });

  it('reads the sinks again on refresh', async () => {
    let reads = 0;

    mockRaspIntegrationsSection();

    server.use(
      http.get(RASP_INTEGRATIONS_URLS.sinks, () => {
        reads += 1;

        return HttpResponse.json({ integrations: [buildRaspSink()] });
      })
    );

    await openSinks();
    await waitFor(() => expect(reads).toBe(1));

    await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

    await waitFor(() => expect(reads).toBe(2));
  });
});

describe('RaspSinksPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  describe('the key figures', () => {
    it('counts the connected sinks, those needing attention, and sums deliveries and failures', async () => {
      const active = buildRaspSink();
      const paused = buildRaspPausedSink();

      mockRaspIntegrationsSection({ sinks: [active, paused] });

      await openSinks();

      expect(tile(akMT('rasp.integrations.sinks.connected'))).toHaveTextContent(
        akMT('rasp.integrations.sinks.connectedValue', { connected: '1', total: '2' })
      );

      expect(tile(akMT('rasp.integrations.sinks.connected'))).toHaveTextContent(
        akMT('rasp.integrations.sinks.needAttention', { count: 1 })
      );

      expect(tile(akMT('rasp.integrations.sinks.delivered'))).toHaveTextContent(
        (active.delivered + paused.delivered).toLocaleString('en-US')
      );

      expect(tile(akMT('rasp.integrations.sinks.failures'))).toHaveTextContent(
        paused.failures.toLocaleString('en-US')
      );
    });
  });

  describe('the sinks', () => {
    it('lists every sink with its endpoint, state, counts and last error', async () => {
      const active = buildRaspSink();
      const paused = buildRaspPausedSink({ name: '' });

      mockRaspIntegrationsSection({ sinks: [active, paused] });

      await openSinks();

      const [first, second] = within(sinksTable()).getAllByRole('row').slice(1);

      expect(first).toHaveTextContent(active.name);
      expect(first).toHaveTextContent(active.url);
      expect(first).toHaveTextContent(akMT('rasp.integrations.sinks.state.active'));
      expect(first).toHaveTextContent(akMT('rasp.integrations.sinks.noError'));

      expect(second).toHaveTextContent(paused.kind);
      expect(second).toHaveTextContent(akMT('rasp.integrations.sinks.state.paused'));
      expect(second).toHaveTextContent(paused.lastError);
    });

    it('names a sink that was never attempted, and a state it does not know as the API spells it', async () => {
      mockRaspIntegrationsSection({
        sinks: [buildRaspSink({ lastAttemptAt: null, state: 'disabled' })],
      });

      await openSinks();

      expect(
        within(sinksTable()).getByText(akMT('rasp.integrations.sinks.never'))
      ).toBeInTheDocument();

      expect(within(sinksTable()).getByText('disabled')).toBeInTheDocument();
    });

    it('says when there is no sink yet, and how to add one', async () => {
      mockRaspIntegrationsSection({ sinks: [] });

      await renderAtRoute(SINKS);

      expect(
        await screen.findByText(akMT('rasp.integrations.sinks.emptyTitle'))
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.integrations.sinks.emptyHint'))).toBeInTheDocument();
    });

    it('stands placeholders in while the sinks are read', async () => {
      mockRaspIntegrationsSection();
      server.use(http.get(RASP_INTEGRATIONS_URLS.sinks, () => delay('infinite')));

      await renderAtRoute(SINKS);

      expect(await screen.findAllByRole('status')).not.toHaveLength(0);
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('quotes the refusal of the sinks', async () => {
      mockRaspIntegrationsSection();

      server.use(
        http.get(RASP_INTEGRATIONS_URLS.sinks, () =>
          raspRefusal(403, 'scope_missing', 'events:read is required.')
        )
      );

      await renderAtRoute(SINKS);

      expect(
        await screen.findByText('403 scope_missing events:read is required.')
      ).toBeInTheDocument();
    });

    it('resumes a paused sink and reads the sinks again', async () => {
      const paused = buildRaspPausedSink();
      const resumed: string[] = [];

      mockRaspIntegrationsSection({ sinks: [paused] });

      server.use(
        http.post(RASP_INTEGRATIONS_URLS.resume, ({ request }) => {
          resumed.push(request.url);
          mockRaspIntegrationsSection({ sinks: [{ ...paused, state: 'active', failures: 0 }] });

          return HttpResponse.json({ integration: { ...paused, state: 'active' } });
        })
      );

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.resumeLabel', { name: paused.name }),
        })
      );

      await waitFor(() => expect(resumed[0]).toContain(`/integrations/${paused.id}/resume`));

      expect(
        await within(sinksTable()).findByText(akMT('rasp.integrations.sinks.state.active'))
      ).toBeInTheDocument();
    });

    it('deletes a sink and reads the sinks again', async () => {
      const sink = buildRaspSink();
      const deleted: string[] = [];

      mockRaspIntegrationsSection({ sinks: [sink] });

      server.use(
        http.delete(RASP_INTEGRATIONS_URLS.sink, ({ request }) => {
          deleted.push(new URL(request.url).pathname);
          mockRaspIntegrationsSection({ sinks: [] });

          return HttpResponse.json({ ok: true });
        })
      );

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.deleteLabel', { name: sink.name }),
        })
      );

      await waitFor(() => expect(deleted[0]).toMatch(new RegExp(`/integrations/${sink.id}$`)));

      expect(
        await screen.findByText(akMT('rasp.integrations.sinks.emptyTitle'))
      ).toBeInTheDocument();
    });

    it('quotes the refusal of a resume', async () => {
      const paused = buildRaspPausedSink();

      mockRaspIntegrationsSection({ sinks: [paused] });
      server.use(http.post(RASP_INTEGRATIONS_URLS.resume, () => raspRefusal(403, 'scope_missing')));

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.resumeLabel', { name: paused.name }),
        })
      );

      expect(await screen.findByText('scope_missing')).toBeInTheDocument();
    });

    it('offers no add, resume or delete to a member who cannot write integrations', async () => {
      const paused = buildRaspPausedSink();

      mockRaspMe({ scopes: ['events:read'] });
      mockRaspIntegrationsSection({ sinks: [paused] });

      await openSinks();

      expect(
        screen.queryByRole('link', { name: akMT('rasp.integrations.addSink') })
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', {
          name: akMT('rasp.integrations.sinks.resumeLabel', { name: paused.name }),
        })
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', {
          name: akMT('rasp.integrations.sinks.deleteLabel', { name: paused.name }),
        })
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('heading', { name: akMT('rasp.integrations.add.title') })
      ).not.toBeInTheDocument();
    });
  });

  describe('the delivery log', () => {
    it("opens a sink's log with the count in every state and its deliveries", async () => {
      const sink = buildRaspSink();
      const dead = buildRaspDelivery({ state: 'dead', lastErrorClass: 'receiver_5xx' });
      const pending = buildRaspDelivery({ state: 'pending', deliveredAt: null });
      const deliveries = buildRaspDeliveriesPage({ items: [dead, pending] });

      mockRaspIntegrationsSection({ sinks: [sink], deliveries });

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.openLogLabel', { name: sink.name }),
        })
      );

      const log = await screen.findByRole('table', {
        name: akMT('rasp.integrations.log.tableCaption', { name: sink.name }),
      });

      const counts = document.querySelector('[data-test-rasp-delivery-counts]');

      expect(counts).toHaveTextContent(
        akMT('rasp.integrations.log.count', {
          state: 'delivered',
          count: deliveries.counts.delivered.toLocaleString('en-US'),
        })
      );

      const [first, second] = within(log).getAllByRole('row').slice(1);

      expect(first).toHaveTextContent(String(dead.eventId));
      expect(first).toHaveTextContent('receiver_5xx');
      expect(first).toHaveTextContent(akMT('rasp.integrations.log.hints.dead'));
      expect(second).toHaveTextContent(akMT('rasp.integrations.log.noAttemptYet'));
    });

    it('narrows the log to a state, and closes it', async () => {
      const sink = buildRaspSink();
      const states: (string | null)[] = [];

      mockRaspIntegrationsSection({ sinks: [sink] });

      server.use(
        http.get(RASP_INTEGRATIONS_URLS.deliveries, ({ request }) => {
          states.push(new URL(request.url).searchParams.get('state'));

          return HttpResponse.json(buildRaspDeliveriesPage({ items: [] }));
        })
      );

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.openLogLabel', { name: sink.name }),
        })
      );

      const filters = await screen.findByRole('group', {
        name: akMT('rasp.integrations.log.filterLabel'),
      });

      await userEvent.click(within(filters).getByRole('button', { name: 'dead' }));

      await waitFor(() => expect(states).toEqual([null, 'dead']));

      expect(within(filters).getByRole('button', { name: 'dead' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      expect(await screen.findByText(akMT('rasp.integrations.log.emptyTitle'))).toBeInTheDocument();

      await userEvent.click(
        within(sinksTable()).getByRole('button', { name: akMT('rasp.integrations.sinks.closeLog') })
      );

      expect(
        screen.queryByRole('group', { name: akMT('rasp.integrations.log.filterLabel') })
      ).not.toBeInTheDocument();
    });

    it('quotes the refusal of the log', async () => {
      const sink = buildRaspSink();

      mockRaspIntegrationsSection({ sinks: [sink] });

      server.use(
        http.get(RASP_INTEGRATIONS_URLS.deliveries, () => raspRefusal(400, 'filter_invalid'))
      );

      await openSinks();

      await userEvent.click(
        screen.getByRole('button', {
          name: akMT('rasp.integrations.sinks.openLogLabel', { name: sink.name }),
        })
      );

      expect(await screen.findByText('400 filter_invalid')).toBeInTheDocument();
    });
  });

  describe('adding a sink', () => {
    it('sends the kind, name, endpoint and secret, then clears the form', async () => {
      const bodies: unknown[] = [];
      const url = faker.internet.url();
      const secret = faker.internet.password();

      mockRaspIntegrationsSection();

      server.use(
        http.post(RASP_INTEGRATIONS_URLS.sinks, async ({ request }) => {
          bodies.push(await request.json());

          return HttpResponse.json({ integration: buildRaspSink() });
        })
      );

      await openSinks();

      await userEvent.type(screen.getByLabelText(akMT('rasp.integrations.add.name')), 'SOC relay');
      await userEvent.type(screen.getByLabelText(akMT('rasp.integrations.add.url')), url);
      await userEvent.type(screen.getByLabelText(akMT('rasp.integrations.add.secret')), secret);

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.integrations.add.submit') })
      );

      await waitFor(() =>
        expect(bodies).toEqual([{ kind: 'webhook', name: 'SOC relay', url, secret }])
      );

      await waitFor(() =>
        expect(screen.getByLabelText(akMT('rasp.integrations.add.url'))).toHaveValue('')
      );
    });

    it('holds Add until an endpoint is typed, and sends no secret when none is', async () => {
      const bodies: unknown[] = [];

      mockRaspIntegrationsSection();

      server.use(
        http.post(RASP_INTEGRATIONS_URLS.sinks, async ({ request }) => {
          bodies.push(await request.json());

          return HttpResponse.json({ integration: buildRaspSink() });
        })
      );

      await openSinks();

      const add = screen.getByRole('button', { name: akMT('rasp.integrations.add.submit') });

      expect(add).toBeDisabled();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.integrations.add.url')),
        'https://a.example'
      );

      await userEvent.click(add);

      await waitFor(() =>
        expect(bodies).toEqual([{ kind: 'webhook', name: '', url: 'https://a.example' }])
      );
    });

    it("quotes the egress wall's refusal", async () => {
      mockRaspIntegrationsSection();

      server.use(
        http.post(RASP_INTEGRATIONS_URLS.sinks, () =>
          raspRefusal(400, 'sink_url_refused', 'The host is not allowed.')
        )
      );

      await openSinks();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.integrations.add.url')),
        'https://internal.example'
      );

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.integrations.add.submit') })
      );

      expect(
        await screen.findByText('sink_url_refused — The host is not allowed.')
      ).toBeInTheDocument();
    });
  });
});
