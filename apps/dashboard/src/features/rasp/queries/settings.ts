import { queryOptions } from '@tanstack/react-query';

import { RaspService, type ApiRaspEvalRunsFilter } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the entitlement ledger is read again while Licensing is open. */
const LICENCES_REFRESH_MS = 15_000;

/** How many audit entries are read: the newest 200, as the console it replaces read. */
export const RASP_AUDIT_LIMIT = 200;

/** How many cases of a run are read at once. */
const EVAL_CASES_LIMIT = 100;

/** The cache keys of the Settings section, beneath the organization's RASP root. */
export const raspSettingsKeys = {
  sdkEnrollments: (organizationId: string) =>
    [...raspKeys.all(organizationId), 'sdk', 'enrollments'] as const,
  sdkBundle: (organizationId: string, enrollmentId: string) =>
    [...raspSettingsKeys.sdkEnrollments(organizationId), enrollmentId, 'bundle'] as const,
  licences: (organizationId: string) => [...raspKeys.all(organizationId), 'licensing'] as const,
  licenceKeys: (organizationId: string) =>
    [...raspSettingsKeys.licences(organizationId), 'key-status'] as const,
  audit: (organizationId: string) => [...raspKeys.all(organizationId), 'audit'] as const,
  auditApprovals: (organizationId: string) =>
    [...raspSettingsKeys.audit(organizationId), 'approvals'] as const,
  evals: (organizationId: string) => [...raspKeys.all(organizationId), 'evals'] as const,
  evalRuns: (organizationId: string, filters: ApiRaspEvalRunsFilter) =>
    [...raspSettingsKeys.evals(organizationId), 'runs', 'list', filters] as const,
  evalRun: (organizationId: string, runId: string) =>
    [...raspSettingsKeys.evals(organizationId), 'runs', runId] as const,
  evalCases: (organizationId: string, runId: string) =>
    [...raspSettingsKeys.evalRun(organizationId, runId), 'cases'] as const,
  evalCase: (organizationId: string, caseId: string) =>
    [...raspSettingsKeys.evals(organizationId), 'cases', caseId] as const,
  evalEvidence: (organizationId: string, evidenceId: string) =>
    [...raspSettingsKeys.evals(organizationId), 'evidence', evidenceId] as const,
};

/**
 * Builds the query for the Android SDK releases registered in the organization.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the releases.
 */
export const raspSdkEnrollmentsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.sdkEnrollments(organizationId),
    queryFn: async () => (await RaspService.getSdkIntegrations(organizationId)).integrations,
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for the public bundle of one registered release.
 *
 * @param organizationId - The organization whose console it is.
 * @param enrollmentId - The release, empty while none is chosen.
 * @returns Query options resolving to the bundle.
 */
export const raspSdkBundleOptions = (organizationId: string, enrollmentId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.sdkBundle(organizationId, enrollmentId),
    queryFn: () => RaspService.getSdkBundle(organizationId, enrollmentId),
    enabled: Boolean(organizationId && enrollmentId),
  });

/**
 * Builds the query for the entitlement ledger, read again every 15 seconds
 * while the page is open, as the console it replaces read it.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the entitlements.
 */
export const raspLicencesOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.licences(organizationId),
    queryFn: async () => (await RaspService.getLicences(organizationId)).licences,
    enabled: Boolean(organizationId),
    refetchInterval: LICENCES_REFRESH_MS,
  });

/**
 * Builds the query for the licence signing keys and their custody.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the keys and the custody ladder.
 */
export const raspLicenceKeysOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.licenceKeys(organizationId),
    queryFn: () => RaspService.getLicenceKeyStatus(organizationId),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for the newest `RASP_AUDIT_LIMIT` audit entries.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the entries and the total.
 */
export const raspAuditOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.audit(organizationId),
    queryFn: () => RaspService.getAudit(organizationId, RASP_AUDIT_LIMIT),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for the four-eyes approvals, pending and decided, as the
 * audit page records them.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to both lists.
 */
export const raspAuditApprovalsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.auditApprovals(organizationId),
    queryFn: () => RaspService.getApprovals(organizationId),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for a page of the organization's imported eval runs.
 *
 * @param organizationId - The organization whose console it is.
 * @param filters - The run dimensions applied, and the page's cursor.
 * @returns Query options resolving to the runs and the next cursor.
 */
export const raspEvalRunsOptions = (organizationId: string, filters: ApiRaspEvalRunsFilter) =>
  queryOptions({
    queryKey: raspSettingsKeys.evalRuns(organizationId, filters),
    queryFn: () => RaspService.getEvalRuns(organizationId, filters),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for one eval run, with its sources and artefacts.
 *
 * @param organizationId - The organization whose console it is.
 * @param runId - The run.
 * @returns Query options resolving to the run.
 */
export const raspEvalRunOptions = (organizationId: string, runId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.evalRun(organizationId, runId),
    queryFn: async () => (await RaspService.getEvalRun(organizationId, runId)).run,
    enabled: Boolean(organizationId && runId),
  });

/**
 * Builds the query for the first 100 cases of one eval run.
 *
 * @param organizationId - The organization whose console it is.
 * @param runId - The run.
 * @returns Query options resolving to the cases.
 */
export const raspEvalCasesOptions = (organizationId: string, runId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.evalCases(organizationId, runId),
    queryFn: async () =>
      (await RaspService.getEvalCases(organizationId, runId, EVAL_CASES_LIMIT)).items,
    enabled: Boolean(organizationId && runId),
  });

/**
 * Builds the query for one eval case, with how it reads and its evidence.
 *
 * @param organizationId - The organization whose console it is.
 * @param caseId - The case, empty while none is chosen.
 * @returns Query options resolving to the case.
 */
export const raspEvalCaseOptions = (organizationId: string, caseId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.evalCase(organizationId, caseId),
    queryFn: async () => (await RaspService.getEvalCase(organizationId, caseId)).case,
    enabled: Boolean(organizationId && caseId),
  });

/**
 * Builds the query for what is known about one piece of eval evidence.
 *
 * @param organizationId - The organization whose console it is.
 * @param evidenceId - The evidence, empty when the case names none.
 * @returns Query options resolving to its metadata.
 */
export const raspEvalEvidenceOptions = (organizationId: string, evidenceId: string) =>
  queryOptions({
    queryKey: raspSettingsKeys.evalEvidence(organizationId, evidenceId),
    queryFn: async () => (await RaspService.getEvalEvidence(organizationId, evidenceId)).evidence,
    enabled: Boolean(organizationId && evidenceId),
  });
