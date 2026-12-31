import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';

import {
  buildRaspDelivery,
  buildRaspIntegrationSummary,
  buildRaspSplunk,
  buildRaspWebhook,
} from '@tests/factories/rasp-integrations';

import {
  FAKE_NEW_SECRET,
  FAKE_SECRET,
  mockRaspIntegrations,
  RASP_INTEGRATIONS_URLS,
} from '@tests/rasp/integrations';

import { buildRaspListedAppRow, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const INTEGRATIONS = '/dashboard/rasp/integrations';
const SPLUNK = `${INTEGRATIONS}/splunk`;
const WEBHOOKS = `${INTEGRATIONS}/webhooks`;
const WALLET = 'com.example.wallet';
const SPLUNK_URL = 'https://splunk.example.com:8088/services/collector';
const FAKE_TOKEN = 'FAKE-TOKEN-NOT-REAL';

const panel = () => within(screen.getByRole('dialog'));
const inPanel = (name: string) => panel().getByRole('button', { name });
const press = async (name: string) => userEvent.click(screen.getByRole('button', { name }));
const pressInPanel = async (name: string) => userEvent.click(inPanel(name));
const closed = async () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

const cardOf = (id: 'splunk' | 'webhooks') => {
  const card = document.querySelector<HTMLElement>(`[data-test-rasp-integration-card="${id}"]`);

  return within(card ?? document.body);
};

const type = async (label: string, value: string) => {
  const field = panel().getByLabelText(label);

  await userEvent.clear(field);

  if (value) {
    await userEvent.type(field, value);
  }
};

const choose = async (label: string, option: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: label }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

/** Opens an integration's menu and presses one of its items. */
const pressInMenu = async (name: string, item: string) => {
  await userEvent.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};

/** Opens the page of Splunk or of a webhook, by its name. */
const openPage = async (address: string, name: string) => {
  const rendered = await renderAtRoute(address);

  await screen.findByRole('heading', { level: 1, name });

  return rendered;
};

const copied = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  copied.mockReset().mockResolvedValue();

  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: copied },
    configurable: true,
  });

  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe({ scopes: ['events:read', 'integration:write'] });
  mockRaspAppsSection({ apps: [buildRaspListedAppRow({ appId: WALLET, name: 'Wallet' })] });
});

describe('RaspIntegrationsPage', () => {
  it('offers to connect what is not connected', async () => {
    mockRaspIntegrations();
    await renderAtRoute(INTEGRATIONS);

    expect(await cardOf('splunk').findByRole('button', { name: 'Connect' })).toBeInTheDocument();
    expect(cardOf('webhooks').getByRole('button', { name: 'Connect' })).toBeInTheDocument();
  });

  it('shows the status of what is connected, with a link to its page', async () => {
    mockRaspIntegrations({
      integrations: [
        buildRaspSplunk(),
        buildRaspWebhook({ status: 'failing' }),
        buildRaspWebhook(),
      ],
    });

    await renderAtRoute(INTEGRATIONS);

    expect(await cardOf('splunk').findByText('Integrated')).toBeInTheDocument();
    expect(cardOf('webhooks').getByText('Failing')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Manage Splunk' })).toHaveAttribute('href', SPLUNK);

    expect(screen.getByRole('link', { name: 'Manage Webhooks' })).toHaveAttribute('href', WEBHOOKS);
  });

  it('lists what the old console added until it is deleted', async () => {
    const slack = buildRaspWebhook({ kind: 'slack', name: 'Alerts' });
    const { writes } = mockRaspIntegrations({ integrations: [slack] });

    await renderAtRoute(INTEGRATIONS);

    expect(await screen.findByText('Added in the old console')).toBeInTheDocument();

    await pressInMenu('Alerts', 'Delete');
    await pressInPanel('Delete');

    await waitFor(() =>
      expect(screen.queryByText('Added in the old console')).not.toBeInTheDocument()
    );

    expect(writes).toEqual([{ method: 'DELETE', path: `integrations/${slack.id}`, body: null }]);
  });

  it('offers nothing that changes an integration without the permission', async () => {
    mockRaspMe({ scopes: ['events:read'] });
    mockRaspIntegrations({ integrations: [buildRaspWebhook({ kind: 'slack' })] });

    await renderAtRoute(INTEGRATIONS);
    await screen.findByText('Added in the old console');

    expect(screen.queryByRole('button', { name: 'Connect' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
  });

  it('offers to read again when the integrations were refused', async () => {
    mockRaspIntegrations();

    server.use(
      http.get(RASP_INTEGRATIONS_URLS.integrations, () => raspRefusal(403, 'scope_missing'), {
        once: true,
      })
    );

    await renderAtRoute(INTEGRATIONS);
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));

    expect(await cardOf('splunk').findByRole('button', { name: 'Connect' })).toBeInTheDocument();
  });

  it('shows the cards while the integrations are read', async () => {
    mockRaspIntegrations();
    server.use(http.get(RASP_INTEGRATIONS_URLS.integrations, () => delay('infinite')));

    await renderAtRoute(INTEGRATIONS);

    expect(await screen.findByRole('heading', { name: 'Splunk' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Connect' })).not.toBeInTheDocument();
  });
});

describe('connecting Splunk', () => {
  const openConnect = async () => {
    const rendered = await renderAtRoute(INTEGRATIONS);

    await userEvent.click(await cardOf('splunk').findByRole('button', { name: 'Connect' }));

    return rendered;
  };

  const fillStepOne = async () => {
    await type('HTTP Event Collector URL', SPLUNK_URL);
    await type('Token', FAKE_TOKEN);
  };

  it('says what is missing until the field changes, and sends nothing', async () => {
    const { writes } = mockRaspIntegrations();

    await openConnect();
    await type('HTTP Event Collector URL', 'http://splunk.example.com');
    await pressInPanel('Save and proceed');

    expect(panel().getByText('Enter an address that starts with https://')).toBeInTheDocument();
    expect(panel().getByText('Enter the token')).toBeInTheDocument();

    await type('Token', FAKE_TOKEN);

    expect(panel().queryByText('Enter the token')).not.toBeInTheDocument();
    expect(panel().getByText('Enter an address that starts with https://')).toBeInTheDocument();
    expect(writes).toEqual([]);
  });

  it('masks the token and keeps the browser from filling it in', async () => {
    mockRaspIntegrations();
    await openConnect();

    expect(panel().getByLabelText('Token')).toHaveAttribute('type', 'password');
    expect(panel().getByLabelText('Token')).toHaveAttribute('autocomplete', 'off');
  });

  it('stays on the first step when Splunk refuses the token', async () => {
    mockRaspIntegrations({
      check: { accepted: false, statusCode: 403, errorClass: 'token-refused' },
    });

    await openConnect();
    await fillStepOne();
    await pressInPanel('Save and proceed');

    expect(
      await panel().findByText('Splunk refused the token (403). Check it and try again.')
    ).toBeInTheDocument();

    expect(panel().getByText('Step 1 of 2')).toBeInTheDocument();
  });

  it('says so when Splunk could not be reached', async () => {
    mockRaspIntegrations({
      check: { accepted: false, statusCode: null, errorClass: 'sink-unreachable' },
    });

    await openConnect();
    await fillStepOne();
    await pressInPanel('Save and proceed');

    expect(await panel().findByText(/Could not be reached/)).toBeInTheDocument();
  });

  it('keeps what was typed when going back', async () => {
    mockRaspIntegrations();
    await openConnect();
    await fillStepOne();
    await pressInPanel('Save and proceed');
    await panel().findByText('Step 2 of 2');
    await pressInPanel('Back');

    expect(panel().getByLabelText('HTTP Event Collector URL')).toHaveValue(SPLUNK_URL);
    expect(panel().getByLabelText('Token')).toHaveValue(FAKE_TOKEN);
  });

  it('connects nothing when cancelled on the last step', async () => {
    const { writes } = mockRaspIntegrations();

    await openConnect();
    await fillStepOne();
    await pressInPanel('Save and proceed');
    await panel().findByText('Step 2 of 2');
    await pressInPanel('Cancel');
    await closed();

    expect(writes.map(({ path }) => path)).toEqual(['integrations/check-splunk']);
  });

  it('sends what was chosen and opens the page of Splunk', async () => {
    const { writes } = mockRaspIntegrations();
    const { router, queryClient } = await openConnect();

    await fillStepOne();
    await type('Index (optional)', 'rasp');
    await pressInPanel('Save and proceed');
    await panel().findByText('Step 2 of 2');
    await choose('Apps', 'Wallet');
    await choose('Severity', 'High and above');
    await userEvent.click(panel().getByRole('switch', { name: 'Include user and device IDs' }));
    await pressInPanel('Integrate');

    expect(await screen.findByRole('heading', { level: 1, name: 'Splunk' })).toBeInTheDocument();
    expect(await screen.findByText('Splunk integrated')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(SPLUNK);

    expect(writes).toEqual([
      {
        method: 'POST',
        path: 'integrations/check-splunk',
        body: { url: SPLUNK_URL, token: FAKE_TOKEN },
      },
      {
        method: 'POST',
        path: 'integrations',
        body: {
          kind: 'splunk',
          name: 'Splunk',
          url: SPLUNK_URL,
          secret: FAKE_TOKEN,
          index: 'rasp',
          appIds: [WALLET],
          minSeverity: 'high',
          includeIds: false,
        },
      },
    ]);

    await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]));

    expect(
      JSON.stringify(
        queryClient
          .getQueryCache()
          .getAll()
          .map(({ state }) => state)
      )
    ).not.toContain(FAKE_TOKEN);

    expect(document.documentElement.outerHTML).not.toContain(FAKE_TOKEN);
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(FAKE_TOKEN);
  });

  it('keeps the panel and says why when connecting is refused', async () => {
    mockRaspIntegrations();

    server.use(
      http.post(RASP_INTEGRATIONS_URLS.integrations, () => raspRefusal(409, 'splunk_connected'))
    );

    await openConnect();
    await fillStepOne();
    await pressInPanel('Save and proceed');
    await panel().findByText('Step 2 of 2');
    await pressInPanel('Integrate');

    expect(
      await panel().findByText('Splunk is already connected. Close this and open its page.')
    ).toBeInTheDocument();
  });
});

describe('RaspWebhooksPage', () => {
  it('lists each webhook with its address, events and status', async () => {
    const fraud = buildRaspWebhook({
      name: 'Fraud engine',
      url: 'https://fraud.example.com/rasp',
      minSeverity: 'high',
    });

    const paused = buildRaspWebhook({ status: 'paused', lastAttemptAt: null });

    mockRaspIntegrations({ integrations: [fraud, paused, buildRaspSplunk()] });
    await renderAtRoute(WEBHOOKS);

    const row = await screen.findByRole('row', { name: /Fraud engine/ });

    expect(row).toHaveTextContent('fraud.example.com/rasp');
    expect(row).not.toHaveTextContent('https://');
    expect(row).toHaveTextContent('Detections, high and above');
    expect(row).toHaveTextContent('Active');

    expect(screen.getByRole('link', { name: 'Fraud engine' })).toHaveAttribute(
      'href',
      `${WEBHOOKS}/${fraud.id}`
    );

    expect(screen.getByRole('row', { name: new RegExp(paused.name) })).toHaveTextContent('Paused');
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('offers one button and no table when there are no webhooks', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });
    await renderAtRoute(WEBHOOKS);

    expect(await screen.findByText('No webhooks yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Add webhook' })).toHaveLength(1);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows its real headings while the webhooks are read', async () => {
    mockRaspIntegrations();
    server.use(http.get(RASP_INTEGRATIONS_URLS.integrations, () => delay('infinite')));

    await renderAtRoute(WEBHOOKS);

    expect(await screen.findByText('Loading webhooks')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Endpoint' })).toBeInTheDocument();
  });

  it('checks the name and the address of a new webhook', async () => {
    const { writes } = mockRaspIntegrations();

    await renderAtRoute(WEBHOOKS);
    await userEvent.click(await screen.findByRole('button', { name: 'Add webhook' }));
    await pressInPanel('Add webhook');

    expect(panel().getByText('Enter a name')).toBeInTheDocument();
    expect(panel().getByText('Enter an address that starts with https://')).toBeInTheDocument();
    expect(writes).toEqual([]);
  });

  it('shows the secret of a new webhook once, and nowhere after that', async () => {
    const { writes } = mockRaspIntegrations();
    const { queryClient } = await renderAtRoute(WEBHOOKS);

    await userEvent.click(await screen.findByRole('button', { name: 'Add webhook' }));
    await type('Name', ' Fraud engine ');
    await type('Endpoint URL', 'https://fraud.example.com/rasp');
    await pressInPanel('Add webhook');

    expect(await panel().findByText(FAKE_SECRET)).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(panel().getByText(FAKE_SECRET)).toBeInTheDocument();

    await pressInPanel('Copy the signing secret');

    expect(copied).toHaveBeenCalledWith(FAKE_SECRET);
    expect(await screen.findByText('Signing secret copied')).toBeInTheDocument();

    await pressInPanel('Send test event');

    expect(await screen.findByText('Test event delivered')).toBeInTheDocument();
    expect(panel().getByText(FAKE_SECRET)).toBeInTheDocument();

    await pressInPanel('Done');
    await closed();

    expect(screen.getByRole('link', { name: 'Fraud engine' })).toBeInTheDocument();

    expect(writes[0].body).toEqual({
      kind: 'webhook',
      name: 'Fraud engine',
      url: 'https://fraud.example.com/rasp',
      appIds: [],
      minSeverity: 'low',
      includeIds: true,
      generateSecret: true,
    });

    await waitFor(() => {
      const states = [
        ...queryClient.getQueryCache().getAll(),
        ...queryClient.getMutationCache().getAll(),
      ].map(({ state }) => state);

      expect(JSON.stringify(states)).not.toContain(FAKE_SECRET);
    });

    expect(document.documentElement.outerHTML).not.toContain(FAKE_SECRET);
    expect(window.location.href).not.toContain(FAKE_SECRET);
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(FAKE_SECRET);
  });

  it('does not say the secret was copied when the browser refuses', async () => {
    copied.mockRejectedValue(new Error('denied'));
    mockRaspIntegrations();
    await renderAtRoute(WEBHOOKS);
    await userEvent.click(await screen.findByRole('button', { name: 'Add webhook' }));
    await type('Name', 'Fraud engine');
    await type('Endpoint URL', 'https://fraud.example.com/rasp');
    await pressInPanel('Add webhook');
    await userEvent.click(await panel().findByRole('button', { name: 'Copy the signing secret' }));

    await waitFor(() => expect(copied).toHaveBeenCalled());
    expect(screen.queryByText('Signing secret copied')).not.toBeInTheDocument();
  });

  it('edits a webhook from its saved settings', async () => {
    const webhook = buildRaspWebhook({
      name: 'Fraud engine',
      settingsRevision: 4,
      minSeverity: 'medium',
    });

    const { writes } = mockRaspIntegrations({ integrations: [webhook] });

    await renderAtRoute(WEBHOOKS);
    await pressInMenu('Fraud engine', 'Edit');

    expect(panel().getByLabelText('Endpoint URL')).toHaveValue(webhook.url);
    expect(panel().getByRole('combobox', { name: 'Severity' })).toHaveTextContent('Medium');
    expect(panel().queryByLabelText('Token')).not.toBeInTheDocument();

    await type('Name', 'Fraud team');
    await pressInPanel('Save');

    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Fraud team' })).toBeInTheDocument();

    expect(writes).toEqual([
      {
        method: 'PATCH',
        path: `integrations/${webhook.id}`,
        body: {
          settingsRevision: 4,
          name: 'Fraud team',
          url: webhook.url,
          appIds: [],
          minSeverity: 'medium',
          includeIds: true,
        },
      },
    ]);
  });

  it.each([
    ['changed_meanwhile', 409, /Someone else changed this integration/],
    ['egress_refused', 400, /Events cannot be sent to this address/],
    ['app_unknown', 400, /app_unknown/],
  ])(
    'keeps the panel and what was typed when a save fails with %s',
    async (reason, status, said) => {
      mockRaspIntegrations({ integrations: [buildRaspWebhook({ name: 'Fraud engine' })] });
      server.use(http.patch(RASP_INTEGRATIONS_URLS.integration, () => raspRefusal(status, reason)));

      await renderAtRoute(WEBHOOKS);
      await pressInMenu('Fraud engine', 'Edit');
      await type('Name', 'Fraud team');
      await pressInPanel('Save');

      expect(await panel().findByText(said)).toBeInTheDocument();
      expect(panel().getByLabelText('Name')).toHaveValue('Fraud team');
    }
  );

  it('asks before it rotates a secret, then shows the new one once', async () => {
    const webhook = buildRaspWebhook({ name: 'Fraud engine' });
    const { writes } = mockRaspIntegrations({ integrations: [webhook] });

    await renderAtRoute(WEBHOOKS);
    await pressInMenu('Fraud engine', 'Rotate secret');
    await pressInPanel('Cancel');
    await closed();

    expect(writes).toEqual([]);

    await pressInMenu('Fraud engine', 'Rotate secret');
    await pressInPanel('Yes, rotate');

    expect(await panel().findByText(FAKE_NEW_SECRET)).toBeInTheDocument();

    await pressInPanel('Done');
    await closed();

    expect(document.documentElement.outerHTML).not.toContain(FAKE_NEW_SECRET);

    await pressInMenu('Fraud engine', 'Rotate secret');

    expect(inPanel('Yes, rotate')).toBeInTheDocument();
  });

  it('asks before it deletes a webhook, and deletes that one only', async () => {
    const webhook = buildRaspWebhook({ name: 'Fraud engine' });
    const other = buildRaspWebhook({ name: 'Data lake' });
    const { writes } = mockRaspIntegrations({ integrations: [webhook, other] });

    await renderAtRoute(WEBHOOKS);
    await pressInMenu('Fraud engine', 'Delete webhook');
    await pressInPanel('Keep it');
    await closed();

    expect(writes).toEqual([]);

    await pressInMenu('Fraud engine', 'Delete webhook');
    await pressInPanel('Delete webhook');

    expect(await screen.findByText('Fraud engine deleted')).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Fraud engine' })).not.toBeInTheDocument()
    );

    expect(screen.getByRole('link', { name: 'Data lake' })).toBeInTheDocument();
  });

  it('says in the panel why a delete was refused', async () => {
    mockRaspIntegrations({ integrations: [buildRaspWebhook({ name: 'Fraud engine' })] });
    server.use(http.delete(RASP_INTEGRATIONS_URLS.integration, () => raspRefusal(403, 'no_scope')));

    await renderAtRoute(WEBHOOKS);
    await pressInMenu('Fraud engine', 'Delete webhook');
    await pressInPanel('Delete webhook');

    expect(await panel().findByText(/no_scope/)).toBeInTheDocument();
    await pressInPanel('Keep it');
    await closed();
    expect(screen.getByRole('link', { name: 'Fraud engine' })).toBeInTheDocument();
  });
});

describe('the page of an integration', () => {
  it('shows the last 24 hours and the settings of Splunk', async () => {
    mockRaspIntegrations({
      integrations: [
        buildRaspSplunk({
          index: 'rasp',
          appIds: [WALLET],
          minSeverity: 'critical',
          includeIds: false,
        }),
      ],
      summary: buildRaspIntegrationSummary([{ delivered: 1200, waiting: 3, failed: 72 }]),
    });

    await openPage(SPLUNK, 'Splunk');

    const figure = (id: string) => document.querySelector(`[data-test-rasp-figure="${id}"]`);
    const setting = (id: string) => document.querySelector(`[data-test-rasp-key-value="${id}"]`);

    await waitFor(() => expect(figure('delivered')).toHaveTextContent('1,200'));
    expect(figure('waiting')).toHaveTextContent('3');
    expect(figure('failed')).toHaveTextContent('72');

    expect(setting('address')).toHaveTextContent(SPLUNK_URL);
    expect(setting('index')).toHaveTextContent('rasp');
    expect(setting('apps')).toHaveTextContent(WALLET);
    expect(setting('severity')).toHaveTextContent('Critical only');
    expect(setting('ids')).toHaveTextContent('Left out');
    expect(screen.getByText(/^Connected on .* by ana@example.com$/)).toBeInTheDocument();
  });

  it('reads the chart out, bar by bar, and draws a day without events', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      summary: buildRaspIntegrationSummary([{ delivered: 2, failed: 1 }]),
    });

    await openPage(SPLUNK, 'Splunk');

    expect(
      await screen.findByRole('button', { name: /3 events\. Delivered 2, Failed 1$/ })
    ).toBeInTheDocument();

    expect(screen.getAllByRole('button', { name: /no events$/ })).toHaveLength(11);
  });

  it('shows no index for a webhook', async () => {
    const webhook = buildRaspWebhook();

    mockRaspIntegrations({ integrations: [webhook] });
    await openPage(`${WEBHOOKS}/${webhook.id}`, webhook.name);

    expect(document.querySelector('[data-test-rasp-key-value="address"]')).toBeInTheDocument();
    expect(document.querySelector('[data-test-rasp-key-value="index"]')).not.toBeInTheDocument();
  });

  it('says since when it fails, and leads to what failed', async () => {
    const { pages } = mockRaspIntegrations({
      integrations: [
        buildRaspSplunk({
          status: 'failing',
          failingSince: '2026-12-31T08:00:00Z',
          lastStatusCode: 503,
        }),
      ],
      deliveries: [buildRaspDelivery({ state: 'dead' })],
    });

    const { router } = await openPage(SPLUNK, 'Splunk');

    expect(screen.getByText(/^Splunk has not accepted events since 31 Dec/)).toBeInTheDocument();
    expect(screen.getByText('Answered 503')).toBeInTheDocument();

    await press('View failed');
    await screen.findByRole('table', { name: 'Deliveries' });

    expect(router.state.location.search).toEqual({ tab: 'deliveries', status: 'failed' });
    expect(pages.at(-1)).toEqual({ state: 'failed', limit: '10', offset: '0' });
  });

  it('pauses, takes it back, and offers no test while paused', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });
    await openPage(SPLUNK, 'Splunk');
    await pressInMenu('Splunk', 'Pause');

    expect(await screen.findByText(/^Paused by ben@example.com on 31 Dec/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send test event' })).not.toBeInTheDocument();

    await press('Undo');

    expect(await screen.findByText('Pause undone')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send test event' })).toBeInTheDocument();
    expect(screen.queryByText(/^Paused by/)).not.toBeInTheDocument();
  });

  it.each([
    ['ana@example.com', /^Paused by ana@example.com on 31 Dec/],
    ['', /^Paused on 31 Dec [\d:]+\.$/],
    [null, /because its secret could not be read/],
  ])('says who paused it when that is %j', async (pausedBy, said) => {
    mockRaspIntegrations({
      integrations: [
        buildRaspSplunk({ status: 'paused', pausedAt: '2026-12-31T09:12:00Z', pausedBy }),
      ],
    });

    await openPage(SPLUNK, 'Splunk');

    expect(screen.getByText(said)).toBeInTheDocument();
  });

  it('resumes', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk({ status: 'paused' })] });
    await openPage(SPLUNK, 'Splunk');
    await pressInMenu('Splunk', 'Resume');

    expect(await screen.findByText('Splunk resumed')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send test event' })).toBeInTheDocument();
  });

  it('says why a pause was refused and leaves it active', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });
    server.use(http.post(RASP_INTEGRATIONS_URLS.pause, () => raspRefusal(403, 'no_scope')));
    await openPage(SPLUNK, 'Splunk');
    await pressInMenu('Splunk', 'Pause');

    expect(await screen.findByText(/no_scope/)).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('asks before it disconnects Splunk, then returns to the list', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });

    const { router } = await openPage(SPLUNK, 'Splunk');

    await pressInMenu('Splunk', 'Disconnect');
    await pressInPanel('Yes, disconnect');

    expect(await screen.findByText('Splunk disconnected')).toBeInTheDocument();
    expect(await cardOf('splunk').findByRole('button', { name: 'Connect' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(INTEGRATIONS);
  });

  it('keeps the token of Splunk unless one is typed or the address changes', async () => {
    const splunk = buildRaspSplunk();
    const { writes } = mockRaspIntegrations({ integrations: [splunk] });

    await openPage(SPLUNK, 'Splunk');
    await press('Edit');

    expect(panel().getByLabelText('Token')).toHaveValue('');
    expect(panel().queryByLabelText('Name')).not.toBeInTheDocument();

    await type('Index (optional)', 'rasp');
    await pressInPanel('Save');
    await closed();

    expect(writes).toEqual([
      {
        method: 'PATCH',
        path: `integrations/${splunk.id}`,
        body: {
          settingsRevision: 1,
          url: SPLUNK_URL,
          index: 'rasp',
          appIds: [],
          minSeverity: 'low',
          includeIds: true,
        },
      },
    ]);

    await press('Edit');
    await type('HTTP Event Collector URL', 'https://other.example.com');
    await pressInPanel('Save');

    expect(
      panel().getByText('Enter the token again, because the address changed')
    ).toBeInTheDocument();

    await type('Token', FAKE_TOKEN);
    await pressInPanel('Save');
    await closed();

    expect(writes.slice(1).map(({ path }) => path)).toEqual([
      'integrations/check-splunk',
      `integrations/${splunk.id}`,
    ]);

    expect(writes[2].body).toMatchObject({ token: FAKE_TOKEN, url: 'https://other.example.com' });
  });

  it('says how a test event went, and in Splunk how to find it', async () => {
    const { writes } = mockRaspIntegrations({ integrations: [buildRaspSplunk()] });

    await openPage(SPLUNK, 'Splunk');
    await press('Send test event');

    expect(await panel().findByText('Splunk accepted the test event.')).toBeInTheDocument();
    expect(panel().getByText('Answered 200')).toBeInTheDocument();
    expect(panel().getByText('84 ms')).toBeInTheDocument();

    await pressInPanel('Copy the search');

    expect(copied).toHaveBeenCalledWith('index=rasp test_run="abc"');

    await pressInPanel('Send again');
    await panel().findByText('Splunk accepted the test event.');

    expect(writes).toHaveLength(2);
  });

  it('offers no search when the test event was refused, nor for a webhook', async () => {
    const webhook = buildRaspWebhook({ name: 'Fraud engine' });

    mockRaspIntegrations({
      integrations: [webhook],
      test: { ok: false, statusCode: null, errorClass: 'sink-timeout' },
    });

    await openPage(`${WEBHOOKS}/${webhook.id}`, 'Fraud engine');
    await press('Send test event');

    expect(await panel().findByText('Not accepted')).toBeInTheDocument();
    expect(panel().getByText('Did not answer in time')).toBeInTheDocument();
    expect(panel().queryByText('Find it in Splunk')).not.toBeInTheDocument();
  });

  it.each([
    ['Splunk without headers', buildRaspSplunk(), SPLUNK, false],
    ['a webhook with its headers', buildRaspWebhook({ id: 'w-1' }), `${WEBHOOKS}/w-1`, true],
  ])('shows a sample event for %s', async (_, integration, address, hasHeaders) => {
    mockRaspIntegrations({ integrations: [integration] });
    await openPage(address, integration.name);
    await press('View sample event');

    expect(await panel().findByText(/"threatId": "device.root"/)).toBeInTheDocument();
    expect(panel().queryAllByText('X-Appknox-Signature')).toHaveLength(hasHeaders ? 1 : 0);
  });

  it('offers a member without the permission to look only', async () => {
    mockRaspMe({ scopes: ['events:read'] });

    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: [buildRaspDelivery({ state: 'dead' })],
    });

    await openPage(`${SPLUNK}?tab=deliveries`, 'Splunk');
    await userEvent.click(await screen.findByRole('button', { name: /^Details of/ }));
    await panel().findByText('Event body');

    for (const name of ['Edit', 'Send test event', 'Send again', /^Resend/, /^Actions for/]) {
      expect(screen.queryByRole('button', { name, hidden: true })).not.toBeInTheDocument();
    }
  });

  it('keeps the header when the figures were refused', async () => {
    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });
    server.use(http.get(RASP_INTEGRATIONS_URLS.summary, () => raspRefusal(403, 'no_figures')));
    await openPage(SPLUNK, 'Splunk');

    expect(await screen.findAllByText(/no_figures/)).not.toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it.each([
    [SPLUNK, 'Splunk is not connected'],
    [`${WEBHOOKS}/gone`, 'This webhook does not exist'],
  ])('says that there is nothing at %s', async (address, said) => {
    mockRaspIntegrations();
    await renderAtRoute(address);

    expect(await screen.findByText(said)).toBeInTheDocument();
  });
});

describe('the deliveries of an integration', () => {
  const DELIVERIES = `${SPLUNK}?tab=deliveries`;

  const openDeliveries = async (address = DELIVERIES) => {
    const rendered = await openPage(address, 'Splunk');

    await screen.findByRole('table', { name: 'Deliveries' });

    return rendered;
  };

  it('lists each delivery and narrows them to a status', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: [
        buildRaspDelivery(),
        buildRaspDelivery({ state: 'pending' }),
        buildRaspDelivery({ state: 'dead', attempts: 8 }),
        buildRaspDelivery({ state: 'dropped' }),
      ],
    });

    await openDeliveries();
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(5));
    await choose('Status', 'Failed');
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3));
    await choose('Status', 'Waiting');
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2));
    expect(screen.getAllByRole('row')[1]).toHaveTextContent('Waiting');
  });

  it('says so when no delivery has the status, or none was made', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: [buildRaspDelivery()],
    });

    await openPage(`${DELIVERIES}&status=failed`, 'Splunk');

    expect(await screen.findByText('No failed events')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Resend/ })).not.toBeInTheDocument();

    mockRaspIntegrations({ integrations: [buildRaspSplunk()] });
    await choose('Status', 'All');

    expect(await screen.findByText('No deliveries yet')).toBeInTheDocument();
  });

  it('turns pages, and starts at the first one when the filter changes', async () => {
    const { pages } = mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: Array.from({ length: 12 }, () => buildRaspDelivery()),
    });

    const { router } = await openDeliveries();

    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3));

    expect(router.state.location.search).toMatchObject({ limit: 10, offset: 10 });

    await choose('Status', 'Delivered');

    await waitFor(() =>
      expect(pages.at(-1)).toEqual({ state: 'delivered', limit: '10', offset: '0' })
    );
  });

  it('opens a failed delivery and sends it again', async () => {
    const delivery = buildRaspDelivery({ state: 'dead', attempts: 8, lastStatusCode: 503 });
    const splunk = buildRaspSplunk();
    const { writes } = mockRaspIntegrations({ integrations: [splunk], deliveries: [delivery] });

    await openDeliveries();
    await userEvent.click(screen.getByRole('button', { name: /^Details of/ }));

    expect(await panel().findByText('Answered 503')).toBeInTheDocument();
    expect(panel().getByText(delivery.deviceEventId)).toBeInTheDocument();
    expect(panel().getByText(/"threatId": "device.root"/)).toBeInTheDocument();

    await pressInPanel('Send again');

    expect(await screen.findByText('The event will be sent again')).toBeInTheDocument();
    await closed();

    expect(writes).toEqual([
      {
        method: 'POST',
        path: `integrations/${splunk.id}/outbox/${delivery.id}/replay`,
        body: null,
      },
    ]);
  });

  it('does not offer to send a delivered event again', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: [buildRaspDelivery()],
    });

    await openDeliveries();
    await userEvent.click(screen.getByRole('button', { name: /^Details of/ }));
    await panel().findByText('Accepted');

    expect(panel().queryByRole('button', { name: 'Send again' })).not.toBeInTheDocument();
  });

  it('sends every failed event again, not only those of the page', async () => {
    const { writes } = mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: Array.from({ length: 12 }, () => buildRaspDelivery({ state: 'dead' })),
    });

    await openDeliveries();
    await press('Resend 12 failed events');

    expect(await screen.findByText('12 events will be sent again')).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Resend/ })).not.toBeInTheDocument()
    );

    expect(writes).toHaveLength(1);
  });

  it('sends nothing again while paused', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk({ status: 'paused' })],
      deliveries: [buildRaspDelivery({ state: 'dead' })],
    });

    await openDeliveries();

    expect(screen.queryByRole('button', { name: /^Resend/ })).not.toBeInTheDocument();
  });

  it('says why events could not be sent again', async () => {
    mockRaspIntegrations({
      integrations: [buildRaspSplunk()],
      deliveries: [buildRaspDelivery({ state: 'dead' })],
    });

    server.use(
      http.post(RASP_INTEGRATIONS_URLS.resendFailed, () =>
        HttpResponse.json({ reason: 'integration_paused' }, { status: 409 })
      )
    );

    await openDeliveries();
    await press('Resend 1 failed event');

    expect(await screen.findByText(/integration_paused/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resend 1 failed event' })).toBeInTheDocument();
  });
});
