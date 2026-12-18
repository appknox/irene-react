import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspHealthRow,
  type ApiRaspInstallRow,
  type ApiRaspQuarantineRow,
  type ApiRaspQuarantineSummary,
  type ApiRaspRiskPage,
  type ApiRaspTenantReadiness,
} from '@irene/api/services/rasp';

import {
  buildRaspHealth,
  buildRaspInstallRow,
  buildRaspQuarantineRow,
  buildRaspQuarantineSummary,
  buildRaspRiskPage,
  buildRaspTenantReadiness,
} from '@tests/factories/rasp-installs';

import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';
import type { RaspInstallState } from '@/features/rasp/queries/installs';

/** The URL patterns of every endpoint the Installs section calls, for a test that overrides one. */
export const RASP_INSTALLS_URLS = {
  installs: raspUrl(RaspEndpoints.installs('*')),
  risk: raspUrl(RaspEndpoints.installsRisk('*')),
  revoke: raspUrl(RaspEndpoints.installRevokeRequest('*', '*')),
  restore: raspUrl(RaspEndpoints.installRestoreRequest('*', '*')),
  quarantine: raspUrl(RaspEndpoints.quarantine('*')),
  quarantineSummary: raspUrl(RaspEndpoints.quarantineSummary('*')),
  health: raspUrl(RaspEndpoints.health('*')),
  readiness: raspUrl(RaspEndpoints.tenantReadiness('*')),
};

/** What the Installs section's endpoints answer; anything left out takes a factory's value. */
export interface RaspInstallsScenario {
  installs?: ApiRaspInstallRow[];

  /** The total of every install, past the page; the page's length unless given. */
  total?: number;

  /** The total each state's count answers with. */
  counts?: Partial<Record<RaspInstallState, number>>;

  risk?: ApiRaspRiskPage;
  quarantine?: ApiRaspQuarantineRow[];
  quarantineSummary?: ApiRaspQuarantineSummary;
  health?: ApiRaspHealthRow;
  readiness?: ApiRaspTenantReadiness;
}

/**
 * Answers every read of the Installs section, its three tabs, for the current
 * test. The installs list answers a count read (`limit=1` with a state) with
 * that state's total from `counts`, and any other read with the installs
 * narrowed to the state asked for.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspInstallsSection(scenario: RaspInstallsScenario = {}) {
  const installs = scenario.installs ?? [buildRaspInstallRow()];

  const answers = {
    installs,
    total: scenario.total ?? installs.length,
    counts: { registered: 0, quarantined: 0, revoked: 0, ...scenario.counts },
    risk: scenario.risk ?? buildRaspRiskPage(),
    quarantine: scenario.quarantine ?? [buildRaspQuarantineRow()],
    quarantineSummary: scenario.quarantineSummary ?? buildRaspQuarantineSummary(),
    health: scenario.health ?? buildRaspHealth(),
    readiness: scenario.readiness ?? buildRaspTenantReadiness(),
  };

  server.use(
    http.get(RASP_INSTALLS_URLS.installs, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const state = params.get('state');

      if (state && params.get('limit') === '1') {
        const counted = Object.entries(answers.counts).find(([key]) => key === state);

        return HttpResponse.json({ installs: [], total: counted?.[1] ?? 0 });
      }

      const page = state ? answers.installs.filter((row) => row.state === state) : answers.installs;

      return HttpResponse.json({ installs: page, total: state ? page.length : answers.total });
    }),
    http.get(RASP_INSTALLS_URLS.risk, () => HttpResponse.json(answers.risk)),
    http.get(RASP_INSTALLS_URLS.quarantine, () => HttpResponse.json({ rows: answers.quarantine })),
    http.get(RASP_INSTALLS_URLS.quarantineSummary, () =>
      HttpResponse.json(answers.quarantineSummary)
    ),
    http.get(RASP_INSTALLS_URLS.health, () => HttpResponse.json(answers.health)),
    http.get(RASP_INSTALLS_URLS.readiness, () => HttpResponse.json(answers.readiness))
  );

  return answers;
}
