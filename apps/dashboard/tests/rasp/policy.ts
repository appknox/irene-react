import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspApprovalRow,
  type ApiRaspAppRow,
  type ApiRaspCurrentPolicy,
  type ApiRaspDefaultPolicy,
  type ApiRaspLocaleTableRow,
  type ApiRaspMessageEntryRow,
  type ApiRaspProfileRow,
  type ApiRaspThreatRow,
} from '@irene/api/services/rasp';

import { buildRaspAppRow } from '@tests/factories';
import { buildRaspCurrentPolicy, buildRaspLocaleTable } from '@tests/factories/rasp-policy';
import { raspRefusal, raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the Policy and Approvals sections call. */
export const RASP_POLICY_URLS = {
  apps: raspUrl(RaspEndpoints.apps('*')),
  threats: raspUrl(RaspEndpoints.threats('*')),
  currentPolicy: raspUrl(RaspEndpoints.policyCurrent('*', '*')),
  preview: raspUrl(RaspEndpoints.policyPreview('*', '*')),
  publishRequest: raspUrl(RaspEndpoints.policyPublishRequest('*', '*')),
  messages: raspUrl(RaspEndpoints.messages('*', '*')),
  message: raspUrl(RaspEndpoints.message('*', '*', '*', '*')),
  messagesTable: raspUrl(RaspEndpoints.messagesTable('*', '*')),
  defaultPolicy: raspUrl(RaspEndpoints.tenantDefaultPolicy('*')),
  profiles: raspUrl(RaspEndpoints.profiles('*')),
  approvals: raspUrl(RaspEndpoints.approvals('*')),
  approvalDecide: raspUrl(RaspEndpoints.approvalDecide('*', '*')),
};

/** What the Policy and Approvals sections' reads answer; anything left out takes a default. */
export interface RaspPolicyScenario {
  apps?: ApiRaspAppRow[];
  threats?: ApiRaspThreatRow[];
  /** The app's live policy; null answers 404 `policy_unavailable`, as for an app with none. */
  currentPolicy?: ApiRaspCurrentPolicy | null;
  messages?: ApiRaspMessageEntryRow[];
  table?: ApiRaspLocaleTableRow;
  defaultPolicy?: ApiRaspDefaultPolicy | null;
  profiles?: ApiRaspProfileRow[];
  pending?: ApiRaspApprovalRow[];
  decided?: ApiRaspApprovalRow[];
}

/**
 * Answers every read of the Policy and Approvals sections for the current
 * test. A test about one answer pins it here, or overrides its URL from
 * `RASP_POLICY_URLS` afterwards to refuse it.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspPolicySection(scenario: RaspPolicyScenario = {}) {
  const answers = {
    apps: scenario.apps ?? [buildRaspAppRow()],
    threats: scenario.threats ?? [],
    currentPolicy:
      scenario.currentPolicy === undefined ? buildRaspCurrentPolicy() : scenario.currentPolicy,
    messages: scenario.messages ?? [],
    table: scenario.table ?? buildRaspLocaleTable(),
    defaultPolicy: scenario.defaultPolicy ?? null,
    profiles: scenario.profiles ?? [],
    pending: scenario.pending ?? [],
    decided: scenario.decided ?? [],
  };

  server.use(
    http.get(RASP_POLICY_URLS.apps, () => HttpResponse.json({ apps: answers.apps })),
    http.get(RASP_POLICY_URLS.threats, () => HttpResponse.json({ threats: answers.threats })),
    http.get(RASP_POLICY_URLS.currentPolicy, () =>
      answers.currentPolicy
        ? HttpResponse.json(answers.currentPolicy)
        : raspRefusal(404, 'policy_unavailable')
    ),
    http.get(RASP_POLICY_URLS.messagesTable, () => HttpResponse.json(answers.table)),
    http.get(RASP_POLICY_URLS.messages, () => HttpResponse.json({ entries: answers.messages })),
    http.get(RASP_POLICY_URLS.defaultPolicy, () =>
      HttpResponse.json({ default: answers.defaultPolicy })
    ),
    http.get(RASP_POLICY_URLS.profiles, () => HttpResponse.json({ profiles: answers.profiles })),
    http.get(RASP_POLICY_URLS.approvals, () =>
      HttpResponse.json({ pending: answers.pending, decided: answers.decided })
    )
  );

  return answers;
}

/** One request as it reached the network: its URL and JSON body. */
export interface RaspCapturedRequest {
  url: string;
  body: unknown;
}

/**
 * Records every request one write endpoint receives, answering each with the
 * response given.
 *
 * @param method - The HTTP method.
 * @param url - The URL pattern, from `RASP_POLICY_URLS`.
 * @param respond - What to answer each request with.
 * @returns The requests received, in order.
 */
export function captureRaspWrite(
  method: 'post' | 'put' | 'delete',
  url: string,
  respond: () => Response
) {
  const requests: RaspCapturedRequest[] = [];

  server.use(
    http[method](url, async ({ request }) => {
      const text = await request.text();

      requests.push({ url: request.url, body: text ? JSON.parse(text) : null });

      return respond();
    })
  );

  return requests;
}
