import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspAppBuildRow,
  type ApiRaspAppOverviewRow,
  type ApiRaspAppRow,
  type ApiRaspBuildRow,
  type ApiRaspCapabilitiesRow,
  type ApiRaspCursorPage,
  type ApiRaspEventsDigest,
  type ApiRaspOverviewRow,
  type ApiRaspProfileRow,
} from '@irene/api/services/rasp';

import {
  buildRaspAppBuildsPage,
  buildRaspAppOverview,
  buildRaspAppRow,
  buildRaspBuildRow,
  buildRaspCapabilities,
  buildRaspEventsDigest,
  buildRaspOverview,
} from '@tests/factories';

import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the Apps section reads, for a test that overrides one. */
export const RASP_APPS_URLS = {
  apps: raspUrl(RaspEndpoints.apps('*')),
  digest: raspUrl(RaspEndpoints.eventsDigest('*')),
  overview: raspUrl(RaspEndpoints.overview('*')),
  profiles: raspUrl(RaspEndpoints.profiles('*')),
  appOverview: raspUrl(RaspEndpoints.appOverview('*', '*')),
  appBuilds: raspUrl(RaspEndpoints.appBuilds('*', '*')),
  appCapabilities: raspUrl(RaspEndpoints.appCapabilities('*', '*')),
  build: raspUrl(RaspEndpoints.build('*', '*')),
  buildArtefact: raspUrl(RaspEndpoints.buildArtefact('*', '*')),
};

/** What the Apps section's endpoints answer; anything left out takes a factory's value. */
export interface RaspAppsScenario {
  apps?: ApiRaspAppRow[];
  digest?: ApiRaspEventsDigest;
  overview?: ApiRaspOverviewRow;
  profiles?: ApiRaspProfileRow[];
  appOverview?: ApiRaspAppOverviewRow;
  appBuilds?: ApiRaspCursorPage<ApiRaspAppBuildRow>;
  capabilities?: ApiRaspCapabilitiesRow;
  build?: ApiRaspBuildRow;
}

/**
 * Answers every read of the Apps section, list, detail and protect flow, for
 * the current test. A test about one answer pins it here, or overrides its URL
 * from `RASP_APPS_URLS` afterwards to refuse it.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspAppsSection(scenario: RaspAppsScenario = {}) {
  const answers = {
    apps: scenario.apps ?? [buildRaspAppRow()],
    digest: scenario.digest ?? buildRaspEventsDigest(),
    overview: scenario.overview ?? buildRaspOverview(),
    profiles: scenario.profiles ?? [],
    appOverview: scenario.appOverview ?? buildRaspAppOverview(),
    appBuilds: scenario.appBuilds ?? buildRaspAppBuildsPage(),
    capabilities: scenario.capabilities ?? buildRaspCapabilities(),
    build: scenario.build ?? buildRaspBuildRow(),
  };

  server.use(
    http.get(RASP_APPS_URLS.apps, () => HttpResponse.json({ apps: answers.apps })),
    http.get(RASP_APPS_URLS.digest, () => HttpResponse.json(answers.digest)),
    http.get(RASP_APPS_URLS.overview, () => HttpResponse.json(answers.overview)),
    http.get(RASP_APPS_URLS.profiles, () => HttpResponse.json({ profiles: answers.profiles })),
    http.get(RASP_APPS_URLS.appOverview, () => HttpResponse.json(answers.appOverview)),
    http.get(RASP_APPS_URLS.appBuilds, () => HttpResponse.json(answers.appBuilds)),
    http.get(RASP_APPS_URLS.appCapabilities, () => HttpResponse.json(answers.capabilities)),
    http.get(RASP_APPS_URLS.build, () => HttpResponse.json({ build: answers.build }))
  );

  return answers;
}

/** One upload as it reached the network. */
export interface RaspCapturedUpload {
  url: string;
  idempotencyKey: string | null;
}

/**
 * Accepts every build upload as queued under `buildId`, recording each one.
 *
 * @param buildId - The id the server answers with.
 * @returns The uploads received, in order.
 */
export function mockRaspBuildUpload(buildId: string) {
  const uploads: RaspCapturedUpload[] = [];

  server.use(
    http.post(RASP_APPS_URLS.appBuilds, ({ request }) => {
      uploads.push({
        url: request.url,
        idempotencyKey: request.headers.get('x-idempotency-key'),
      });

      return HttpResponse.json({ buildId, status: 'queued' }, { status: 202 });
    })
  );

  return uploads;
}
