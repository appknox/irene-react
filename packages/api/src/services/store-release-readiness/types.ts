import type { ENUMS } from '@irene/enums';

/** The values a scan's `status` takes. */
type ScanStatus = (typeof ENUMS.STORE_RELEASE_SCAN_STATUS.VALUES)[number];

/** The values a scan's `verdict` takes. */
type Verdict = (typeof ENUMS.STORE_RELEASE_VERDICT.VALUES)[number];

/** The values a finding's `severity` takes. */
type FindingSeverity = (typeof ENUMS.STORE_RELEASE_FINDING_SEVERITY.VALUES)[number];

/** The values a report's `pdf_status` takes. */
type ReportStatus = (typeof ENUMS.STORE_RELEASE_REPORT_STATUS.VALUES)[number];

/** The platforms a scan runs against. */
type ScanPlatform = (typeof ENUMS.PLATFORM.VALUES)[number];

/** One finding as a scan's detail carries it, in the server's own field names. */
export interface ApiStoreReleaseReadinessScanFinding {
  id: number;
  check_id: string;
  title: string;
  category: string;
  severity: FindingSeverity;
  passed: boolean | null;
  evidence: string;
  remediation_steps: string[];
  guideline_reference: string;
  platform: ScanPlatform;
  explanation: string;
  source: string;
  field_checked: string;
  expected: string;
  signal_enriched: boolean;
  enrichment_details: Record<string, unknown>;
  is_overridden: boolean;
  overridden_by: string | null;
  overridden_at: string | null;
  override_comment: string;
  created_at: string;
}

/** One scan, as the server sends it. The detail answer adds `findings`; the list leaves it out. */
export interface ApiStoreReleaseReadinessScan {
  id: number;
  file: number;
  file_name: string;
  project_id: number;
  package_name: string;
  platform: ScanPlatform;
  status: ScanStatus;
  verdict: Verdict;
  verdict_display: string;
  total_checks: number;
  passed_count: number;
  failed_count: number;
  blocker_count: number;
  warning_count: number;
  untested_count: number;
  overridden_count: number;
  created_at: string | null;
  completed_at: string | null;
  icon_url: string;
  error_message: string | null;
  updated_at: string | null;
  findings?: ApiStoreReleaseReadinessScanFinding[];
}

/** One finding, as its own endpoint sends it. */
export interface ApiStoreReleaseReadinessFinding {
  id: number;
  check_id: string;
  title: string;
  category: string;
  severity: FindingSeverity;
  passed: boolean | null;
  is_overridden: boolean;
  override_comment: string | null;
  evidence: string;
  remediation_steps?: string[];
  guideline_reference: string;
  explanation: string;
  source: string;
  field_checked: string;
  expected: string;
}

/** A file's report, as the server sends it. */
export interface ApiStoreReleaseReadinessReport {
  id: number;
  language: 'en' | 'ja';
  pdf_progress: number;
  pdf_status: ReportStatus;
  report_password: string;
  generated_on: string | null;
  refresh_available: boolean;
}

/** What the scan list is filtered and paged by; a filter left out is not sent. */
export interface ApiStoreReleaseReadinessScanListParams {
  limit: number;
  offset: number;
  search?: string;
  platform?: ScanPlatform;
  verdict?: Verdict;
}

/** A finding as a scan's detail carries it, with camelCase names and its dates as dates. */
export interface StoreReleaseReadinessScanFinding {
  id: number;
  checkId: string;
  title: string;
  category: string;
  severity: FindingSeverity;
  passed: boolean | null;
  evidence: string;
  remediationSteps: string[];
  guidelineReference: string;
  platform: ScanPlatform;
  explanation: string;
  source: string;
  fieldChecked: string;
  expected: string;
  signalEnriched: boolean;
  enrichmentDetails: Record<string, unknown>;
  isOverridden: boolean;
  overriddenBy: string | null;
  overriddenAt: Date | null;
  overrideComment: string;
  createdAt: Date | null;
}

/** One scan, with its dates as dates and its file named by the id the server gave. */
export interface StoreReleaseReadinessScan {
  id: number;
  fileId: string;
  fileName: string;
  projectId: number;
  packageName: string;
  platform: ScanPlatform;
  status: ScanStatus;
  verdict: Verdict;
  verdictDisplay: string;
  totalChecks: number;
  passedCount: number;
  failedCount: number;
  blockerCount: number;
  warningCount: number;
  untestedCount: number;
  overriddenCount: number;
  createdAt: Date | null;
  completedAt: Date | null;
  iconUrl: string;
  errorMessage: string | null;
  updatedAt: Date | null;
  /** Present on a scan's detail answer; absent from the list. */
  findings?: StoreReleaseReadinessScanFinding[];
}

/** One finding with camelCase names. */
export interface StoreReleaseReadinessFinding {
  id: number;
  checkId: string;
  title: string;
  category: string;
  severity: FindingSeverity;
  passed: boolean | null;
  isOverridden: boolean;
  overrideComment: string | null;
  evidence: string;
  remediationSteps?: string[];
  guidelineReference: string;
  explanation: string;
  source: string;
  fieldChecked: string;
  expected: string;
}

/** A file's report with camelCase names and its generation date as a date. */
export interface StoreReleaseReadinessReport {
  id: number;
  language: 'en' | 'ja';
  pdfProgress: number;
  pdfStatus: ReportStatus;
  reportPassword: string;
  generatedOn: Date | null;
  refreshAvailable: boolean;
}
