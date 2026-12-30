import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPage, ApiPageEnvelope } from '@irene/api/utils/pagination';

import {
  SBOM_VULNERABILITY_SEVERITY,
  type ApiSbomAiSummary,
  type ApiSbomComponent,
  type ApiSbomFile,
  type ApiSbomInventoryComponent,
  type ApiSbomProject,
  type ApiSbomReport,
  type ApiSbomScanSummary,
  type ApiSbomVulnerability,
  type ApiSbomVulnerabilityAudit,
  type SbomAiSummary,
  type SbomComponent,
  type SbomFile,
  type SbomInventoryComponent,
  type SbomProject,
  type SbomReport,
  type SbomScanSummary,
  type SbomVersionRange,
  type SbomVulnerability,
  type SbomVulnerabilityAudit,
  type SbomVulnerabilityAuditVersion,
} from './types';

/** Reads an id the server may send as a number or a string. */
const asId = (value: number | string) => String(value);

/** Reads an id that may be missing. */
const asOptionalId = (value: number | string | null | undefined) =>
  value === null || value === undefined ? null : String(value);

/**
 * Takes the envelope off a list, and tolerates a server that answers a list
 * with a bare array.
 *
 * @param response - The list exactly as the server sent it.
 * @param transform - Normalises one row.
 * @returns The page, with its rows normalised.
 */
export function transformSbomList<TApi, TRow>(
  response: ApiPageEnvelope<TApi> | TApi[],
  transform: (row: TApi) => TRow
): ApiPage<TRow> {
  const page = transformPaginatedResponse<TApi>(
    Array.isArray(response)
      ? { count: response.length, next: null, previous: null, results: response }
      : response
  );

  return { ...page, items: page.items.map(transform) };
}

export const transformSbomFile = (file: ApiSbomFile): SbomFile => ({
  id: asId(file.id),
  fileId: asId(file.file),
  projectId: asId(file.sb_project),
  status: file.status,
  createdAt: file.created_at,
  completedAt: file.completed_at ?? null,
  isOutdated: file.is_outdated,
  isStale: file.is_stale ?? false,
  compositionStatus: file.composition_status ?? null,
  reachabilityStatus: file.reachability_status ?? null,
  reachabilityError: file.reachability_error ?? null,
});

export const transformSbomProject = (project: ApiSbomProject): SbomProject => ({
  id: asId(project.id),
  projectId: asId(project.project),
  name: project.name,
  packageName: project.package_name,
  iconUrl: project.icon_url,
  lastScaAnalysisOn: project.last_sca_analysis_on ?? null,
  platform: project.platform ?? null,
  latestFileName: project.latest_file_name ?? null,
  latestFileIconUrl: project.latest_file_icon_url ?? null,
  dependencyType: project.dependency_type ?? null,
  latestSbFileId: asOptionalId(project.latest_sb_file),
  latestSbFile: project.latest_sb_file_detail
    ? transformSbomFile(project.latest_sb_file_detail)
    : null,
  sbFileId: asOptionalId(project.sb_file),
  vulnerabilitiesCount: project.vulnerabilities_count ?? null,
  status: project.status ?? null,
  compositionScanCompletedAt: project.composition_scan_completed_at ?? null,
  vulnerabilityScanCompletedAt: project.vulnerability_scan_completed_at ?? null,
});

export const transformSbomScanSummary = (summary: ApiSbomScanSummary): SbomScanSummary => ({
  componentCount: summary.component_count,
  applicationCount: summary.application_count,
  libraryCount: summary.library_count,
  frameworkCount: summary.framework_count,
  fileCount: summary.file_count,
  machineLearningModelCount: summary.machine_learning_model_count,
});

export const transformSbomComponent = (component: ApiSbomComponent): SbomComponent => ({
  id: asId(component.id),
  fileId: asId(component.sb_file),
  name: component.name,
  /* The server leaves the type out of some components, which its type does not say. */
  type: component.type ?? '',
  author: component.author,
  licenses: component.licenses,
  version: component.version,
  latestVersion: component.latest_version,
  properties: component.properties,
  vulnerabilitiesCount: component.vulnerabilities_count,
  remediation: component.remediation,
  bomRef: component.bom_ref,
  dependencyCount: component.dependency_count,
  isDependency: component.is_dependency,
  isAiComponent: component.is_ai_component,
  aiConfidence: component.ai_confidence,
  aiArtifactClass: component.ai_artifact_class,
  aiModelName: component.ai_model_name,
  aiModelCategory: component.ai_model_category,
  aiModelIdentificationConfidence: component.ai_model_identification_confidence,
  aiFrameworkName: component.ai_framework_name,
  aiPurpose: component.ai_purpose,
  aiAssociatedModelPath: component.ai_associated_model_path,
  via: component.via,
  viaVersion: component.via_version,
  evidence: component.evidence,
  externalReferences: component.external_references,
  isStaleVulnData: component.is_stale_vuln_data,
  isStaleVersionData: component.is_stale_version_data,
  reachability: component.reachability,
});

export const transformSbomAiSummary = (summary: ApiSbomAiSummary): SbomAiSummary => ({
  total: summary.total,
  byType: summary.by_type,
  aibomSupported: summary.aibom_supported,
});

/**
 * Parses the JSON the server keeps in a version's `version_range`.
 *
 * @param text - The stored JSON.
 * @returns The range, or `null` when the text is not JSON or not an object.
 */
function parseVersionRange(text: string): SbomVersionRange | null {
  try {
    const parsed: unknown = JSON.parse(text);

    return typeof parsed === 'object' && parsed !== null ? (parsed as SbomVersionRange) : null;
  } catch {
    // The server stores free text here for some advisories; the row is kept without a range.
    return null;
  }
}

/**
 * Turns a vulnerability's affected versions into objects, and drops an entry
 * that is identical to one already seen.
 *
 * @param versions - The versions as the server sent them.
 * @returns The distinct versions with their ranges parsed.
 */
function transformAuditVersions(
  versions: ApiSbomVulnerabilityAudit['versions']
): SbomVulnerabilityAuditVersion[] {
  const seen = new Set<string>();

  return (versions ?? []).flatMap((entry) => {
    const key = JSON.stringify(entry);

    if (seen.has(key)) {
      return [];
    }

    seen.add(key);

    return [{ version: entry.version, versionRange: parseVersionRange(entry.version_range) }];
  });
}

/**
 * Normalises the vulnerability of an audit. An audit the server sends without
 * one, which its type does not say, is kept as an unnamed vulnerability of
 * unknown severity, so one record does not lose the rest of the list.
 */
const transformSbomVulnerability = (
  vulnerability: ApiSbomVulnerability | null | undefined
): SbomVulnerability => ({
  id: asOptionalId(vulnerability?.id) ?? '',
  vulnerabilityId: vulnerability?.vulnerability_id ?? '',
  description: vulnerability?.description ?? '',
  detail: vulnerability?.detail ?? '',
  recommendation: vulnerability?.recommendation ?? '',
  sourceName: vulnerability?.source_name ?? '',
  sourceUrl: vulnerability?.source_url ?? '',
  ratings: vulnerability?.ratings ?? [],
  score: vulnerability?.score ?? '',
  severity: vulnerability?.severity ?? SBOM_VULNERABILITY_SEVERITY.UNKNOWN,
});

export const transformSbomVulnerabilityAudit = (
  audit: ApiSbomVulnerabilityAudit
): SbomVulnerabilityAudit => ({
  id: asId(audit.id),
  vulnerability: transformSbomVulnerability(audit.sb_vulnerability),
  versions: transformAuditVersions(audit.versions),
  reachability: audit.reachability ?? null,
});

export const transformSbomReport = (report: ApiSbomReport): SbomReport => ({
  id: asId(report.id),
  fileId: asOptionalId(report.sb_file),
  language: report.language,
  pdfProgress: report.pdf_progress,
  pdfStatus: report.pdf_status,
  reportPassword: report.report_password,
  reportType: report.report_type,
  generatedOn: report.generated_on ?? null,
});

export const transformSbomInventoryComponent = (
  component: ApiSbomInventoryComponent
): SbomInventoryComponent => ({
  id: asId(component.id),
  name: component.name,
  componentName: component.component_name,
  version: component.version,
  componentType: component.component_type,
  purlType: component.purl_type,
  namespace: component.namespace,
  bomRef: component.bom_ref,
  latestVersion: component.latest_version,
  status: component.status,
});
