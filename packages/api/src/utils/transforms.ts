import type { ApiFile, FileSummary } from '@irene/api/services/file';
import type { ApiUser, ApiUserResponse } from '@irene/api/services/user';
import type { ApiPage, ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiStoreReleaseReadinessFinding,
  ApiStoreReleaseReadinessReport,
  ApiStoreReleaseReadinessScan,
  ApiStoreReleaseReadinessScanFinding,
  StoreReleaseReadinessFinding,
  StoreReleaseReadinessReport,
  StoreReleaseReadinessScan,
  StoreReleaseReadinessScanFinding,
} from '@irene/api/services/store-release-readiness';

import type {
  ApiVulnerability,
  ApiVulnerabilityListResponse,
} from '@irene/api/services/vulnerability';

/**
 * Turns the server's list wrapper into the page shape the app reads. Every list
 * endpoint answers the same wrapper, so no service should be interpreting it for
 * itself.
 *
 * @param response - The list response exactly as the server sent it.
 * @returns The rows, the total, whether there is more either side, and the server's own page links.
 */
export const transformPaginatedResponse = <T>(response: ApiPageEnvelope<T>): ApiPage<T> => ({
  items: response.results ?? [],
  count: response.count ?? 0,
  hasNext: Boolean(response.next),
  hasPrevious: Boolean(response.previous),
  nextUrl: response.next ?? null,
  previousUrl: response.previous ?? null,
});

/**
 * Takes the envelope off the account, and names the attributes the way the rest
 * of the API names its fields. A field the server withheld reads as nothing
 * rather than as an empty value.
 *
 * @param response - The account response exactly as the server sent it.
 * @returns The account.
 */
export function transformUserResponse({ data }: ApiUserResponse): ApiUser {
  const { id, attributes } = data;

  return {
    id,
    uuid: attributes.uuid,
    username: attributes.username,
    first_name: attributes['first-name'],
    last_name: attributes['last-name'],
    lang: attributes.lang,
    email: attributes.email ?? null,
    mfa_method: attributes['mfa-method'] ?? null,
    is_trial: Boolean(attributes['is-trial']),
    can_disable_mfa: Boolean(attributes['can-disable-mfa']),
    freshchat_hash: attributes['freshchat-hash'] ?? null,
    socket_id: attributes['socket-id'] ?? null,
  };
}

/**
 * Takes the envelope off the vulnerability catalogue, and names the attributes
 * the way the rest of the API names its fields.
 *
 * @param response - The catalogue response exactly as the server sent it.
 * @returns The vulnerabilities.
 */
export function transformVulnerabilityListResponse(
  response: ApiVulnerabilityListResponse
): ApiVulnerability[] {
  return (response.data ?? []).map(({ id, attributes }) => ({
    id,
    uuid: attributes.uuid,
    name: attributes.name,
    description: attributes.description,
    question: attributes.question,
    success_message: attributes['success-message'],
    business_implication: attributes['business-implication'],
    intro: attributes.intro,
    compliant: attributes.compliant,
    non_compliant: attributes['non-compliant'],
    related_to: attributes['related-to'],
    types: attributes.types,
    is_active: attributes['is-active'],
  }));
}

/** Reads a date the server may have left empty; an empty one is no date at all. */
const toDate = (value: string | null | undefined) => (value ? new Date(value) : null);

/**
 * Names a scan finding's fields in camelCase and reads its dates as dates.
 *
 * @param finding - The finding exactly as the scan's detail carried it.
 * @returns The finding.
 */
export const transformStoreReleaseReadinessScanFinding = (
  finding: ApiStoreReleaseReadinessScanFinding
): StoreReleaseReadinessScanFinding => ({
  id: finding.id,
  checkId: finding.check_id,
  title: finding.title,
  category: finding.category,
  severity: finding.severity,
  passed: finding.passed,
  evidence: finding.evidence,
  remediationSteps: finding.remediation_steps,
  guidelineReference: finding.guideline_reference,
  platform: finding.platform,
  explanation: finding.explanation,
  source: finding.source,
  fieldChecked: finding.field_checked,
  expected: finding.expected,
  signalEnriched: finding.signal_enriched,
  enrichmentDetails: finding.enrichment_details,
  isOverridden: finding.is_overridden,
  overriddenBy: finding.overridden_by,
  overriddenAt: toDate(finding.overridden_at),
  overrideComment: finding.override_comment,
  createdAt: toDate(finding.created_at),
});

/**
 * Names a scan's fields in camelCase, reads its dates as dates and its file as
 * the id the server gave.
 *
 * @param scan - The scan exactly as the server sent it.
 * @returns The scan.
 */
export const transformStoreReleaseReadinessScan = (
  scan: ApiStoreReleaseReadinessScan
): StoreReleaseReadinessScan => ({
  id: scan.id,
  fileId: String(scan.file),
  fileName: scan.file_name,
  projectId: scan.project_id,
  packageName: scan.package_name,
  platform: scan.platform,
  status: scan.status,
  verdict: scan.verdict,
  verdictDisplay: scan.verdict_display,
  totalChecks: scan.total_checks,
  passedCount: scan.passed_count,
  failedCount: scan.failed_count,
  blockerCount: scan.blocker_count,
  warningCount: scan.warning_count,
  untestedCount: scan.untested_count,
  overriddenCount: scan.overridden_count,
  createdAt: toDate(scan.created_at),
  completedAt: toDate(scan.completed_at),
  iconUrl: scan.icon_url,
  errorMessage: scan.error_message,
  updatedAt: toDate(scan.updated_at),
  findings: scan.findings?.map(transformStoreReleaseReadinessScanFinding),
});

/**
 * Names a finding's fields in camelCase.
 *
 * @param finding - The finding exactly as the server sent it.
 * @returns The finding.
 */
export const transformStoreReleaseReadinessFinding = (
  finding: ApiStoreReleaseReadinessFinding
): StoreReleaseReadinessFinding => ({
  id: finding.id,
  checkId: finding.check_id,
  title: finding.title,
  category: finding.category,
  severity: finding.severity,
  passed: finding.passed,
  isOverridden: finding.is_overridden,
  overrideComment: finding.override_comment,
  evidence: finding.evidence,
  remediationSteps: finding.remediation_steps,
  guidelineReference: finding.guideline_reference,
  explanation: finding.explanation,
  source: finding.source,
  fieldChecked: finding.field_checked,
  expected: finding.expected,
});

/**
 * Names a report's fields in camelCase and reads its generation date as a date.
 *
 * @param report - The report exactly as the server sent it.
 * @returns The report.
 */
export const transformStoreReleaseReadinessReport = (
  report: ApiStoreReleaseReadinessReport
): StoreReleaseReadinessReport => ({
  id: report.id,
  language: report.language,
  pdfProgress: report.pdf_progress,
  pdfStatus: report.pdf_status,
  reportPassword: report.report_password,
  generatedOn: toDate(report.generated_on),
  refreshAvailable: report.refresh_available,
});

/**
 * Keeps the part of a file a screen shows: its id and which build it is.
 *
 * @param file - The file exactly as the server sent it.
 * @returns The file's summary.
 */
export const transformFile = (file: ApiFile): FileSummary => ({
  id: String(file.id),
  version: file.version,
  versionCode: file.version_code,
});
