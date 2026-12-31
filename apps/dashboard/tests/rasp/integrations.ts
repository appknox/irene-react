import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspDeliveryRow,
  type ApiRaspIntegrationPatch,
  type ApiRaspIntegrationRequest,
  type ApiRaspIntegrationRow,
  type ApiRaspIntegrationSummary,
  type ApiRaspIntegrationTest,
  type ApiRaspSplunkCheck,
} from '@irene/api/services/rasp';

import { buildRaspIntegrationSummary, buildRaspWebhook } from '@tests/factories/rasp-integrations';
import { raspRefusal, raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

const action = (name: 'pause' | 'resume' | 'test' | 'rotate-secret' | 'resend-failed') =>
  raspUrl(RaspEndpoints.integrationAction('*', '*', name));

/** The URL patterns of every endpoint the integrations call, for a test that overrides one. */
export const RASP_INTEGRATIONS_URLS = {
  integrations: raspUrl(RaspEndpoints.integrations('*')),
  integration: raspUrl(RaspEndpoints.integration('*', '*')),
  splunkCheck: raspUrl(RaspEndpoints.splunkCheck('*')),
  pause: action('pause'),
  resume: action('resume'),
  test: action('test'),
  rotate: action('rotate-secret'),
  resendFailed: action('resend-failed'),
  summary: raspUrl(RaspEndpoints.integrationSummary('*', '*')),
  sample: raspUrl(RaspEndpoints.integrationSample('*', '*')),
  deliveries: raspUrl(RaspEndpoints.integrationDeliveries('*', '*')),
  delivery: raspUrl(RaspEndpoints.integrationDelivery('*', '*', '*')),
  replay: raspUrl(RaspEndpoints.integrationReplay('*', '*', '*')),
};

/** What rasp-api answers when it makes a secret. Neither opens anything. */
export const FAKE_SECRET = 'FAKE-SECRET-NOT-REAL';
export const FAKE_NEW_SECRET = 'FAKE-NEW-SECRET-NOT-REAL';

/** The body of every delivery and of the sample. */
export const EVENT_BODY = { threatId: 'device.root', severity: 'HIGH' };

/** A change the page asked for. */
interface RaspIntegrationWrite {
  method: string;
  path: string;
  body: unknown;
}

/** What there is at first; anything left out is empty, or goes well. */
interface RaspIntegrationsScenario {
  integrations?: ApiRaspIntegrationRow[];
  deliveries?: ApiRaspDeliveryRow[];
  summary?: ApiRaspIntegrationSummary;
  check?: ApiRaspSplunkCheck;
  test?: Partial<ApiRaspIntegrationTest>;
}

/** The states a filter of the deliveries stands for. */
const STATES: Record<string, string[]> = { failed: ['dead', 'dropped'] };

/**
 * Answers every call about integrations for the current test, and keeps what
 * the page changes, so that a read after a change shows it.
 *
 * @param scenario - What there is at first, and how receivers answer.
 * @returns The changes asked for, and the pages of deliveries read.
 */
export function mockRaspIntegrations({
  integrations = [],
  deliveries = [],
  summary = buildRaspIntegrationSummary(),
  check = { accepted: true, statusCode: null, errorClass: '' },
  test = {},
}: RaspIntegrationsScenario = {}) {
  const held = new Map(integrations.map((integration) => [integration.id, integration]));
  const writes: RaspIntegrationWrite[] = [];
  const pages: Array<Record<string, string>> = [];
  let sent = deliveries;

  const partsOf = (request: Request) =>
    new URL(request.url).pathname.replace(/^.*\/integrations\/?/, '').split('/');

  const note = async (request: Request) => {
    const text = await request.text();
    const body: unknown = text ? JSON.parse(text) : null;

    writes.push({
      method: request.method,
      path: new URL(request.url).pathname.replace(/^.*\/rasp\//, ''),
      body,
    });

    return body;
  };

  const change = (request: Request, next: Partial<ApiRaspIntegrationRow>) => {
    const integration = held.get(partsOf(request)[0]);

    if (!integration) {
      return raspRefusal(404, 'integration_unknown');
    }

    const changed = { ...integration, ...next };

    held.set(integration.id, changed);

    return HttpResponse.json({ integration: changed });
  };

  const isFailed = ({ state }: ApiRaspDeliveryRow) => STATES.failed.includes(state);
  const queued = { state: 'pending', attempts: 0 } as const;

  server.use(
    http.get(RASP_INTEGRATIONS_URLS.integrations, () =>
      HttpResponse.json({ integrations: [...held.values()] })
    ),
    http.post(RASP_INTEGRATIONS_URLS.integrations, async ({ request }) => {
      const { kind, name, url, index, appIds, minSeverity, includeIds, generateSecret } =
        (await note(request)) as ApiRaspIntegrationRequest;

      const integration = buildRaspWebhook({
        kind,
        name,
        url,
        index: index ?? '',
        appIds,
        minSeverity,
        includeIds,
      });

      held.set(integration.id, integration);

      return HttpResponse.json({ integration, ...(generateSecret && { secret: FAKE_SECRET }) });
    }),
    http.patch(RASP_INTEGRATIONS_URLS.integration, async ({ request }) => {
      const { name, url, index, settingsRevision, ...filters } = (await note(
        request
      )) as ApiRaspIntegrationPatch;

      return change(request, {
        ...(name && { name }),
        ...(url && { url }),
        ...(index !== undefined && { index }),
        appIds: filters.appIds,
        minSeverity: filters.minSeverity,
        includeIds: filters.includeIds,
        settingsRevision: settingsRevision + 1,
      });
    }),
    http.delete(RASP_INTEGRATIONS_URLS.integration, async ({ request }) => {
      await note(request);
      held.delete(partsOf(request)[0]);

      return HttpResponse.json({ ok: true });
    }),
    http.post(RASP_INTEGRATIONS_URLS.pause, async ({ request }) => {
      await note(request);

      return change(request, {
        status: 'paused',
        pausedAt: '2026-12-31T09:12:00Z',
        pausedBy: 'ben@example.com',
      });
    }),
    http.post(RASP_INTEGRATIONS_URLS.resume, async ({ request }) => {
      await note(request);

      return change(request, { status: 'active', pausedAt: null, pausedBy: null });
    }),
    http.post(RASP_INTEGRATIONS_URLS.test, async ({ request }) => {
      await note(request);

      return HttpResponse.json({
        ok: true,
        statusCode: 200,
        errorClass: '',
        tookMs: 84,
        theSearch: 'index=rasp test_run="abc"',
        ...test,
      });
    }),
    http.post(RASP_INTEGRATIONS_URLS.rotate, async ({ request }) => {
      await note(request);

      return HttpResponse.json({
        integration: held.get(partsOf(request)[0]),
        secret: FAKE_NEW_SECRET,
      });
    }),
    http.post(RASP_INTEGRATIONS_URLS.resendFailed, async ({ request }) => {
      await note(request);

      const count = sent.filter(isFailed).length;

      sent = sent.map((delivery) => (isFailed(delivery) ? { ...delivery, ...queued } : delivery));

      return HttpResponse.json({ count });
    }),
    http.post(RASP_INTEGRATIONS_URLS.replay, async ({ request }) => {
      await note(request);

      const [, , id] = partsOf(request);

      sent = sent.map((delivery) => (delivery.id === id ? { ...delivery, ...queued } : delivery));

      return HttpResponse.json({ ok: true });
    }),
    http.get(RASP_INTEGRATIONS_URLS.summary, () => HttpResponse.json(summary)),
    http.get(RASP_INTEGRATIONS_URLS.sample, ({ request }) => {
      const isWebhook = held.get(partsOf(request)[0])?.kind === 'webhook';

      return HttpResponse.json({
        headers: isWebhook ? { 'X-Appknox-Signature': 'sha256= and a digest' } : {},
        body: EVENT_BODY,
      });
    }),
    http.get(RASP_INTEGRATIONS_URLS.deliveries, ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      const states = STATES[query.state] ?? [query.state];
      const matching = sent.filter(({ state }) => !query.state || states.includes(state));
      const offset = Number(query.offset ?? 0);

      const counts = { pending: 0, delivered: 0, dead: 0, dropped: 0 };

      for (const { state } of sent) {
        counts[state] += 1;
      }

      pages.push(query);

      return HttpResponse.json({
        items: matching.slice(offset, offset + Number(query.limit)),
        nextCursor: null,
        asOf: new Date().toISOString(),
        counts,
      });
    }),
    http.get(RASP_INTEGRATIONS_URLS.delivery, ({ request }) => {
      const [, , id] = partsOf(request);
      const delivery = sent.find((candidate) => candidate.id === id);

      return delivery
        ? HttpResponse.json({ delivery, body: EVENT_BODY })
        : raspRefusal(404, 'delivery_unknown');
    }),
    http.post(RASP_INTEGRATIONS_URLS.splunkCheck, async ({ request }) => {
      await note(request);

      return HttpResponse.json(check);
    })
  );

  return { writes, pages };
}
