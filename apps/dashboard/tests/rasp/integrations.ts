import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspDeliveriesRow,
  type ApiRaspIntegrationRow,
  type ApiRaspReportRow,
} from '@irene/api/services/rasp';

import {
  buildRaspDeliveriesPage,
  buildRaspReport,
  buildRaspSink,
} from '@tests/factories/rasp-integrations';

import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the Integrations section calls, for a test that overrides one. */
export const RASP_INTEGRATIONS_URLS = {
  sinks: raspUrl(RaspEndpoints.integrations('*')),
  sink: raspUrl(RaspEndpoints.integration('*', '*')),
  resume: raspUrl(RaspEndpoints.integrationResume('*', '*')),
  deliveries: raspUrl(RaspEndpoints.integrationDeliveries('*', '*')),
  reports: raspUrl(RaspEndpoints.reports('*')),
  report: raspUrl(RaspEndpoints.report('*', '*')),
  render: raspUrl(RaspEndpoints.reportRender('*', '*')),
};

/** What the Integrations section's reads answer; anything left out takes a factory's value. */
export interface RaspIntegrationsScenario {
  sinks?: ApiRaspIntegrationRow[];
  deliveries?: ApiRaspDeliveriesRow;
  reports?: ApiRaspReportRow[];
}

/**
 * Answers every read of the Integrations section, sinks, delivery log and
 * reports, for the current test. A test about one answer pins it here, or
 * overrides its URL from `RASP_INTEGRATIONS_URLS` afterwards to refuse it.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspIntegrationsSection(scenario: RaspIntegrationsScenario = {}) {
  const answers = {
    sinks: scenario.sinks ?? [buildRaspSink()],
    deliveries: scenario.deliveries ?? buildRaspDeliveriesPage(),
    reports: scenario.reports ?? [buildRaspReport()],
  };

  server.use(
    http.get(RASP_INTEGRATIONS_URLS.sinks, () =>
      HttpResponse.json({ integrations: answers.sinks })
    ),
    http.get(RASP_INTEGRATIONS_URLS.deliveries, () => HttpResponse.json(answers.deliveries)),
    http.get(RASP_INTEGRATIONS_URLS.reports, () => HttpResponse.json({ reports: answers.reports }))
  );

  return answers;
}
