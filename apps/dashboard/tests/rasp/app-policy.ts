import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspAppPolicy,
  type ApiRaspPolicyActivityRow,
  type ApiRaspPolicyResponseRow,
  type ApiRaspPolicyVersionRow,
} from '@irene/api/services/rasp';

import { buildRaspPolicyActivity } from '@tests/factories/rasp-policy';
import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of an app's Policy tab, for a test that overrides one. */
export const RASP_APP_POLICY_URLS = {
  live: raspUrl(RaspEndpoints.appPolicy('*', '*')),
  responses: raspUrl(RaspEndpoints.appPolicyResponses('*', '*')),
  versions: raspUrl(RaspEndpoints.appPolicyVersions('*', '*')),
  activity: raspUrl(RaspEndpoints.appPolicyActivity('*', '*')),
  publish: raspUrl(RaspEndpoints.appPolicyPublish('*', '*')),
  rollout: raspUrl(RaspEndpoints.appPolicyRollout('*', '*')),
  rollback: raspUrl(RaspEndpoints.appPolicyRollback('*', '*')),
};

/** What there is; anything left out is as before the first policy. */
interface RaspAppPolicyScenario {
  policy?: ApiRaspAppPolicy['policy'];
  waiting?: ApiRaspAppPolicy['waiting'];
  responses?: ApiRaspPolicyResponseRow[];
  versions?: ApiRaspPolicyVersionRow[];
  activity?: ApiRaspPolicyActivityRow[];
}

/**
 * Answers an app's Policy tab for the current test. What the page asks for
 * waits from then on, as it does until somebody approves it.
 *
 * @param scenario - What there is.
 * @returns What the page asked for, by path and body.
 */
export function mockRaspAppPolicy({
  policy = null,
  waiting = [],
  responses = [],
  versions = [],
  activity = [],
}: RaspAppPolicyScenario = {}) {
  let held = waiting;
  const asked: Array<[string, unknown]> = [];

  const ask = (url: string, name: string, answer: (row: ApiRaspPolicyActivityRow) => object) =>
    http.post(url, async ({ request }) => {
      const row = buildRaspPolicyActivity({ version: (policy?.version ?? 0) + 1 });

      asked.push([name, await request.json()]);
      held = [...held, row];

      return HttpResponse.json(answer(row));
    });

  server.use(
    http.get(RASP_APP_POLICY_URLS.live, () => HttpResponse.json({ policy, waiting: held })),
    http.get(RASP_APP_POLICY_URLS.responses, () =>
      HttpResponse.json({ version: policy?.version ?? 0, items: responses })
    ),
    http.get(RASP_APP_POLICY_URLS.versions, () =>
      HttpResponse.json({ items: versions, count: versions.length })
    ),
    http.get(RASP_APP_POLICY_URLS.activity, () =>
      HttpResponse.json({ items: activity, count: activity.length })
    ),
    ask(RASP_APP_POLICY_URLS.publish, 'publish', (request) => ({ request })),
    ask(RASP_APP_POLICY_URLS.rollout, 'rollout', (request) => ({ request })),
    ask(RASP_APP_POLICY_URLS.rollback, 'rollback', (approval) => ({ approval }))
  );

  return asked;
}
