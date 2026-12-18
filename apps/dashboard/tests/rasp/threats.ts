import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspAppRow,
  type ApiRaspEventDetail,
  type ApiRaspEventsDigest,
  type ApiRaspEventsPage,
  type ApiRaspPatternsPage,
} from '@irene/api/services/rasp';

import { buildRaspAppRow, buildRaspEventsDigest } from '@tests/factories';
import { buildRaspEventsPage, buildRaspPatternsPage } from '@tests/factories/rasp-threats';
import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the Threats section reads, for a test that overrides one. */
export const RASP_THREATS_URLS = {
  apps: raspUrl(RaspEndpoints.apps('*')),
  digest: raspUrl(RaspEndpoints.eventsDigest('*')),
  events: raspUrl(RaspEndpoints.events('*')),
  event: raspUrl(RaspEndpoints.event('*', '*')),
  patterns: raspUrl(RaspEndpoints.patterns('*')),
};

/** What the Threats section's endpoints answer; anything left out takes a factory's value. */
export interface RaspThreatsScenario {
  apps?: ApiRaspAppRow[];
  digest?: ApiRaspEventsDigest;
  events?: ApiRaspEventsPage;
  event?: ApiRaspEventDetail;
  patterns?: ApiRaspPatternsPage;
}

/**
 * Answers every read of the Threats section, Events and Patterns, for the
 * current test. The digest is registered before the single event, whose
 * pattern `events/*` would otherwise answer `events/digest` too.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspThreatsSection(scenario: RaspThreatsScenario = {}) {
  const answers = {
    apps: scenario.apps ?? [buildRaspAppRow()],
    digest: scenario.digest ?? buildRaspEventsDigest(),
    events: scenario.events ?? buildRaspEventsPage(),
    event: scenario.event ?? { event: {}, theView: 'event', schemaVersion: 1 },
    patterns: scenario.patterns ?? buildRaspPatternsPage(),
  };

  server.use(
    http.get(RASP_THREATS_URLS.apps, () => HttpResponse.json({ apps: answers.apps })),
    http.get(RASP_THREATS_URLS.digest, () => HttpResponse.json(answers.digest)),
    http.get(RASP_THREATS_URLS.events, () => HttpResponse.json(answers.events)),
    http.get(RASP_THREATS_URLS.event, () => HttpResponse.json(answers.event)),
    http.get(RASP_THREATS_URLS.patterns, () => HttpResponse.json(answers.patterns))
  );

  return answers;
}

/**
 * Answers the event stream with whatever `answer` returns for each request,
 * recording the query of every read.
 *
 * @param answer - The page to answer a read with, given its query.
 * @returns The queries received, in order.
 */
export function mockRaspEventsReads(answer: (query: URLSearchParams) => ApiRaspEventsPage) {
  const reads: URLSearchParams[] = [];

  server.use(
    http.get(RASP_THREATS_URLS.events, ({ request }) => {
      const query = new URL(request.url).searchParams;

      reads.push(query);

      return HttpResponse.json(answer(query));
    })
  );

  return reads;
}
