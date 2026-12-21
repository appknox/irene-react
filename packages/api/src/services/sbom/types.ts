import type { ApiPage } from '@irene/api/utils/pagination';

export type { ApiPage };

/**
 * ============================================================
 * CONSTANTS
 * ============================================================
 */

/** How far a scan has got. */
export const SBOM_SCAN_STATUS = {
  PENDING: 1,
  IN_PROGRESS: 2,
  COMPLETED: 3,
  FAILED: 4,
} as const;

export type SbomScanStatus = (typeof SBOM_SCAN_STATUS)[keyof typeof SBOM_SCAN_STATUS];

/** How far a report has got. */
export const SBOM_REPORT_STATUS = {
  PENDING: 1,
  STARTED: 2,
  IN_PROGRESS: 3,
  COMPLETED: 4,
  FAILED: 5,
} as const;

export type SbomReportStatus = (typeof SBOM_REPORT_STATUS)[keyof typeof SBOM_REPORT_STATUS];

/** The severity of a vulnerability, from least to most serious. */
export const SBOM_VULNERABILITY_SEVERITY = {
  UNKNOWN: 1,
  NONE: 2,
  INFO: 3,
  LOW: 4,
  MEDIUM: 5,
  HIGH: 6,
  CRITICAL: 7,
} as const;

export type SbomVulnerabilitySeverity =
  (typeof SBOM_VULNERABILITY_SEVERITY)[keyof typeof SBOM_VULNERABILITY_SEVERITY];

/** How far the reachability analysis of a scan has got. */
export const SBOM_REACHABILITY_SCAN_STATUS = {
  PENDING: 1,
  IN_PROGRESS: 2,
  COMPLETED: 3,
  FAILED: 4,
  SKIPPED: 5,
  TIMED_OUT: 6,
} as const;

export type SbomReachabilityScanStatus =
  (typeof SBOM_REACHABILITY_SCAN_STATUS)[keyof typeof SBOM_REACHABILITY_SCAN_STATUS];

/** How far an inventory export has got. */
export const SBOM_COMPONENT_EXPORT_STATUS = {
  PENDING: 1,
  IN_PROGRESS: 2,
  COMPLETED: 3,
  FAILED: 4,
} as const;

/** The two things a report can be downloaded as. */
export type SbomReportType = 'pdf' | 'cyclonedx_json_file';

/** Which bill of materials a report describes. */
export type SbomReportCategory = 'sbom' | 'ai_bom';

/** What an AI-BOM component is. */
export type SbomArtifactClass =
  | 'model'
  | 'library'
  | 'tokenizer'
  | 'config'
  | 'supporting'
  | 'cloud_endpoint'
  | 'platform_managed_ai'
  | 'runtime_reference';

/** Whether an app has a known vulnerability. */
export type SbomStatus = 'VULNERABLE' | 'SECURE';

/**
 * ============================================================
 * SHARED SHAPES
 * ============================================================
 */

/** The reachability of one vulnerability. Passed through as the server sends it, as irene does. */
export interface SbomReachabilityFinding {
  verdict: string;
  exposure?: string;
  target_presence?: string;
  summary?: string;
  target?: string | null;
  targets?: {
    label?: string | null;
    presence?: string;
    verdict?: string;
    match_technique?: string;
    capability_tier?: string;
    explanation?: string | null;
    narrative?: string | null;
    reasoning?: string | null;
    has_witness?: boolean;
  }[];
  targets_count?: number;
  blockers?: string[];
  witness_path?: { caller: string; callee: string; edge_type?: string }[];
  witness_nodes?: {
    signature: string;
    note?: string | null;
    owner?: { kind: string; component_ref?: string | null; label?: string | null } | null;
    edge_type?: string;
  }[];
}

/** The reachability roll-up of a component. Passed through as the server sends it, as irene does. */
export interface SbomComponentReachability {
  verdict: string;
  exposure?: string;
  code_presence?: string;
  path_found_count: number;
  potential_count?: number;
  no_path_found_count?: number;
  advisory_count: number;
  unknown_count: number;
}

export interface SbomComponentProperty {
  [key: string]: string;
}

/** Where a component was found. Passed through as the server sends it, as irene does. */
export interface SbomComponentEvidence {
  occurrences: { location: string[] };
}

/** A component's links. Passed through as the server sends it, as irene does. */
export interface SbomComponentExternalReferences {
  website: string[];
}

/** A vulnerability's rating. Passed through as the server sends it, as irene does. */
export interface SbomVulnerabilityRating {
  source: { url: string; name: string };
  score?: number;
  severity?: SbomVulnerabilitySeverity;
  method: string;
  vector: string;
  justification: string;
}

/** A version range as the server stores it inside `version_range`. */
export interface SbomVersionRange {
  version: string | null;
  less_than?: string | null;
  less_than_or_equal?: string | null;
  /** The key the backend stores for a `<=` bound. */
  less_than_equal?: string | null;
  patched?: string | null;
}

/** The server sends an id as a number, but a path segment such as 'sample' is a string. */
export type ApiSbomId = number | string;

/**
 * ============================================================
 * API SHAPES (the server's snake_case field names)
 * ============================================================
 */

/** One scan of an app. */
export interface ApiSbomFile {
  id: ApiSbomId;
  file: ApiSbomId;
  sb_project: ApiSbomId;
  status: SbomScanStatus;
  created_at: string;
  completed_at: string | null;
  is_outdated: boolean;
  is_stale?: boolean;
  composition_status?: SbomScanStatus | null;
  reachability_status?: SbomReachabilityScanStatus | null;
  reachability_error?: string | null;
}

/**
 * An app with an SBOM. The list fields are absent from older backends and the
 * history fields are sent only with `history=true`.
 */
export interface ApiSbomProject {
  id: ApiSbomId;
  project: ApiSbomId;
  name: string;
  package_name: string;
  icon_url: string;
  last_sca_analysis_on: string | null;
  platform?: number | null;
  latest_file_name?: string | null;
  latest_file_icon_url?: string | null;
  dependency_type?: string | null;
  latest_sb_file?: ApiSbomId | null;
  /** The latest scan, embedded in list answers so a row needs no second request. */
  latest_sb_file_detail?: ApiSbomFile | null;
  /** History mode: the scan this row describes. */
  sb_file?: ApiSbomId | null;
  vulnerabilities_count?: number | null;
  status?: SbomStatus | null;
  composition_scan_completed_at?: string | null;
  vulnerability_scan_completed_at?: string | null;
}

export interface ApiSbomScanSummary {
  component_count: number;
  application_count: number;
  library_count: number;
  framework_count: number;
  file_count: number;
  machine_learning_model_count: number;
}

/** One component of a scan: a library, framework, file or ML model. */
export interface ApiSbomComponent {
  id: ApiSbomId;
  sb_file: ApiSbomId;
  name: string;
  type: string;
  author: string;
  licenses: string[];
  version: string;
  latest_version: string;
  properties: SbomComponentProperty[];
  vulnerabilities_count: number;
  remediation: string;
  bom_ref: string;
  dependency_count: number;
  is_dependency: boolean;
  is_ai_component: boolean;
  ai_confidence: string;
  ai_artifact_class: SbomArtifactClass | null;
  ai_model_name: string;
  ai_model_category: string;
  ai_model_identification_confidence: string;
  ai_framework_name: string;
  ai_purpose: string;
  ai_associated_model_path: string;
  via: string | null;
  via_version: string | null;
  evidence: SbomComponentEvidence | null;
  external_references: SbomComponentExternalReferences | null;
  is_stale_vuln_data: boolean;
  is_stale_version_data: boolean;
  reachability: SbomComponentReachability | null;
}

export interface ApiSbomAiSummary {
  total: number;
  by_type: Record<string, number>;
  aibom_supported: boolean;
}

export interface ApiSbomVulnerability {
  id: ApiSbomId;
  vulnerability_id: string;
  description: string;
  detail: string;
  recommendation: string;
  source_name: string;
  source_url: string;
  ratings: SbomVulnerabilityRating[];
  score: string;
  severity: SbomVulnerabilitySeverity;
}

/** A vulnerability found on a component, with the vulnerability embedded. */
export interface ApiSbomVulnerabilityAudit {
  id: ApiSbomId;
  sb_vulnerability: ApiSbomVulnerability;
  versions: { version: string | null; version_range: string }[];
  reachability: SbomReachabilityFinding | null;
}

export interface ApiSbomReport {
  id: ApiSbomId;
  sb_file: ApiSbomId | null;
  language: 'en' | 'ja';
  pdf_progress: number;
  pdf_status: SbomReportStatus;
  report_password: string;
  report_type: SbomReportCategory;
  generated_on: string | null;
}

/** One row of the component inventory, which spans every app. */
export interface ApiSbomInventoryComponent {
  id: ApiSbomId;
  name: string;
  component_name: string;
  version: string;
  component_type: string;
  purl_type: string;
  namespace: string;
  bom_ref: string;
  latest_version: string;
  status: SbomStatus;
}

export interface ApiSbomComponentExport {
  id: ApiSbomId;
  status: number;
  download_url: string | null;
}

/**
 * ============================================================
 * NORMALISED SHAPES (what the screens read)
 * ============================================================
 */

export interface SbomFile {
  id: string;
  fileId: string;
  projectId: string;
  status: SbomScanStatus;
  createdAt: string;
  completedAt: string | null;
  isOutdated: boolean;
  isStale: boolean;
  compositionStatus: SbomScanStatus | null;
  reachabilityStatus: SbomReachabilityScanStatus | null;
  reachabilityError: string | null;
}

export interface SbomProject {
  id: string;
  /** The app the SBOM belongs to. */
  projectId: string;
  name: string;
  packageName: string;
  iconUrl: string;
  lastScaAnalysisOn: string | null;
  platform: number | null;
  latestFileName: string | null;
  latestFileIconUrl: string | null;
  dependencyType: string | null;
  latestSbFileId: string | null;
  latestSbFile: SbomFile | null;
  /** History mode: the scan this row describes. */
  sbFileId: string | null;
  vulnerabilitiesCount: number | null;
  status: SbomStatus | null;
  compositionScanCompletedAt: string | null;
  vulnerabilityScanCompletedAt: string | null;
}

export interface SbomScanSummary {
  componentCount: number;
  applicationCount: number;
  libraryCount: number;
  frameworkCount: number;
  fileCount: number;
  machineLearningModelCount: number;
}

export interface SbomComponent {
  id: string;
  fileId: string;
  name: string;
  type: string;
  author: string;
  licenses: string[];
  version: string;
  latestVersion: string;
  properties: SbomComponentProperty[];
  vulnerabilitiesCount: number;
  remediation: string;
  bomRef: string;
  dependencyCount: number;
  isDependency: boolean;
  isAiComponent: boolean;
  aiConfidence: string;
  aiArtifactClass: SbomArtifactClass | null;
  aiModelName: string;
  aiModelCategory: string;
  aiModelIdentificationConfidence: string;
  aiFrameworkName: string;
  aiPurpose: string;
  aiAssociatedModelPath: string;
  via: string | null;
  viaVersion: string | null;
  evidence: SbomComponentEvidence | null;
  externalReferences: SbomComponentExternalReferences | null;
  isStaleVulnData: boolean;
  isStaleVersionData: boolean;
  reachability: SbomComponentReachability | null;
}

export interface SbomAiSummary {
  total: number;
  byType: Record<string, number>;
  aibomSupported: boolean;
}

export interface SbomVulnerability {
  id: string;
  vulnerabilityId: string;
  description: string;
  detail: string;
  recommendation: string;
  sourceName: string;
  sourceUrl: string;
  ratings: SbomVulnerabilityRating[];
  score: string;
  severity: SbomVulnerabilitySeverity;
}

/** One affected-version entry, its range parsed; `null` when the server's JSON would not parse. */
export interface SbomVulnerabilityAuditVersion {
  version: string | null;
  versionRange: SbomVersionRange | null;
}

export interface SbomVulnerabilityAudit {
  id: string;
  vulnerability: SbomVulnerability;
  versions: SbomVulnerabilityAuditVersion[];
  reachability: SbomReachabilityFinding | null;
}

export interface SbomReport {
  id: string;
  fileId: string | null;
  language: 'en' | 'ja';
  pdfProgress: number;
  pdfStatus: SbomReportStatus;
  reportPassword: string;
  reportType: SbomReportCategory;
  generatedOn: string | null;
}

export interface SbomInventoryComponent {
  id: string;
  name: string;
  componentName: string;
  version: string;
  componentType: string;
  purlType: string;
  namespace: string;
  bomRef: string;
  latestVersion: string;
  status: SbomStatus;
}

export interface SbomComponentExport {
  id: ApiSbomId;
  status: number;
  downloadUrl: string | null;
}

export interface SbomReportDownloadUrl {
  url: string;
}

/**
 * ============================================================
 * REQUEST SHAPES
 * ============================================================
 */

export interface SbomPageParams {
  limit: number;
  offset: number;
}

export interface SbomProjectListParams extends SbomPageParams {
  q?: string;
  /** -1 means every platform, and is not sent. */
  platform?: number;
}

export interface SbomInventoryListParams extends SbomPageParams {
  q: string;
  component_type?: string;
}

export interface SbomInventoryProjectsParams extends SbomPageParams {
  /** One row per past scan instead of one per app. */
  history?: boolean;
}

/**
 * What a scan's component list can be narrowed by. A key that is unset, null
 * or empty is not sent, so the tree view asks for `type: 1` alone.
 */
export interface SbomComponentListQuery extends SbomPageParams {
  /** 1 asks for the dependency tree's roots. */
  type?: number;
  q?: string;
  is_dependency?: string | boolean | null;
  component_type?: string | null;
  is_ai_component?: boolean | null;
  ai_artifact_class?: string | null;
  ai_confidence?: string | null;
  ordering?: string | null;
  reachability?: string | null;
  has_reachability?: boolean;
}
