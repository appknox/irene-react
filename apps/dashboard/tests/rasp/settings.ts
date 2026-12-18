import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspApprovalRow,
  type ApiRaspAuditRow,
  type ApiRaspCursorPage,
  type ApiRaspEvalCaseDetail,
  type ApiRaspEvalCaseRow,
  type ApiRaspEvalEvidenceMetadata,
  type ApiRaspEvalRunDetail,
  type ApiRaspEvalRunRow,
  type ApiRaspLicenceKeyStatus,
  type ApiRaspLicenceRow,
  type ApiRaspSdkIntegrationRow,
  type ApiRaspSdkPublicBundle,
} from '@irene/api/services/rasp';

import {
  buildRaspAuditRow,
  buildRaspEvalCase,
  buildRaspEvalCaseDetail,
  buildRaspEvalEvidence,
  buildRaspEvalRunDetail,
  buildRaspEvalRunsPage,
  buildRaspLicence,
  buildRaspLicenceKeyStatus,
  buildRaspSdkBundle,
  buildRaspSdkIntegration,
} from '@tests/factories/rasp-settings';

import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of every endpoint the Settings section calls, for a test that overrides one. */
export const RASP_SETTINGS_URLS = {
  sdkEnrollments: raspUrl(RaspEndpoints.sdkEnrollments('*')),
  sdkBundle: raspUrl(RaspEndpoints.sdkEnrollmentBundle('*', '*')),
  licences: raspUrl(RaspEndpoints.licensing('*')),
  licenceKeys: raspUrl(RaspEndpoints.licensingKeyStatus('*')),
  licenceRevoke: raspUrl(RaspEndpoints.licensingRevoke('*', '*')),
  audit: raspUrl(RaspEndpoints.audit('*')),
  approvals: raspUrl(RaspEndpoints.approvals('*')),
  evalRuns: raspUrl(RaspEndpoints.evalRuns('*')),
  evalRun: raspUrl(RaspEndpoints.evalRun('*', '*')),
  evalCases: raspUrl(RaspEndpoints.evalRunCases('*', '*')),
  evalCase: raspUrl(RaspEndpoints.evalCase('*', '*')),
  evalEvidence: raspUrl(RaspEndpoints.evalEvidence('*', '*')),
};

/** What the Settings section's endpoints answer; anything left out takes a factory's value. */
export interface RaspSettingsScenario {
  sdkEnrollments?: ApiRaspSdkIntegrationRow[];
  sdkBundle?: ApiRaspSdkPublicBundle;
  licences?: ApiRaspLicenceRow[];
  licenceKeys?: ApiRaspLicenceKeyStatus;
  audit?: ApiRaspAuditRow[];
  approvals?: { pending: ApiRaspApprovalRow[]; decided: ApiRaspApprovalRow[] };
  evalRuns?: ApiRaspCursorPage<ApiRaspEvalRunRow>;
  evalRun?: ApiRaspEvalRunDetail;
  evalCases?: ApiRaspEvalCaseRow[];
  evalCase?: ApiRaspEvalCaseDetail;
  evalEvidence?: ApiRaspEvalEvidenceMetadata;
}

/**
 * Answers every read of the Settings section, its four tabs, for the current
 * test. A test about one answer pins it here, or overrides its URL from
 * `RASP_SETTINGS_URLS` afterwards to refuse it or to record what was sent.
 *
 * @param scenario - The answers to pin.
 * @returns The answers given, so a test asserts against what the page was sent.
 */
export function mockRaspSettingsSection(scenario: RaspSettingsScenario = {}) {
  const answers = {
    sdkEnrollments: scenario.sdkEnrollments ?? [buildRaspSdkIntegration()],
    sdkBundle: scenario.sdkBundle ?? buildRaspSdkBundle(),
    licences: scenario.licences ?? [buildRaspLicence()],
    licenceKeys: scenario.licenceKeys ?? buildRaspLicenceKeyStatus(),
    audit: scenario.audit ?? [buildRaspAuditRow()],
    approvals: scenario.approvals ?? { pending: [], decided: [] },
    evalRuns: scenario.evalRuns ?? buildRaspEvalRunsPage(),
    evalRun: scenario.evalRun ?? buildRaspEvalRunDetail(),
    evalCases: scenario.evalCases ?? [buildRaspEvalCase()],
    evalCase: scenario.evalCase ?? buildRaspEvalCaseDetail(),
    evalEvidence: scenario.evalEvidence ?? buildRaspEvalEvidence(),
  };

  /* A run's cases are matched before the run, whose pattern would also match them. */
  server.use(
    http.get(RASP_SETTINGS_URLS.sdkEnrollments, () =>
      HttpResponse.json({ integrations: answers.sdkEnrollments })
    ),
    http.get(RASP_SETTINGS_URLS.sdkBundle, () => HttpResponse.json(answers.sdkBundle)),
    http.get(RASP_SETTINGS_URLS.licences, () => HttpResponse.json({ licences: answers.licences })),
    http.get(RASP_SETTINGS_URLS.licenceKeys, () => HttpResponse.json(answers.licenceKeys)),
    http.get(RASP_SETTINGS_URLS.audit, () =>
      HttpResponse.json({ entries: answers.audit, total: answers.audit.length })
    ),
    http.get(RASP_SETTINGS_URLS.approvals, () => HttpResponse.json(answers.approvals)),
    http.get(RASP_SETTINGS_URLS.evalRuns, () => HttpResponse.json(answers.evalRuns)),
    http.get(RASP_SETTINGS_URLS.evalCases, () =>
      HttpResponse.json({
        items: answers.evalCases,
        nextCursor: null,
        asOf: new Date().toISOString(),
      })
    ),
    http.get(RASP_SETTINGS_URLS.evalRun, () => HttpResponse.json({ run: answers.evalRun })),
    http.get(RASP_SETTINGS_URLS.evalCase, () => HttpResponse.json({ case: answers.evalCase })),
    http.get(RASP_SETTINGS_URLS.evalEvidence, () =>
      HttpResponse.json({ evidence: answers.evalEvidence })
    )
  );

  return answers;
}
