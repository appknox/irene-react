import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the reports Luna made, read by report id under the v1 namespace. */
export const ReportEndpoints = {
  /** Reads one report: its title, columns and charts (GET). */
  detail: (id: number | string) =>
    `${API_NAMESPACES.v1}/ai_reporting/reports/${encodeURIComponent(id)}` as const,

  /** One page of the rows, run live (POST). */
  preview: (id: number | string) => `${ReportEndpoints.detail(id)}/preview` as const,

  /** A signed link to the rows as a file (POST). */
  downloadUrl: (id: number | string) => `${ReportEndpoints.detail(id)}/download_url` as const,
};

/** The organization's own switch for AI reporting, which its owner turns on in Organization Settings. */
export const OrganizationAiSettingsEndpoints = {
  detail: (organizationId: number | string) =>
    `${API_NAMESPACES.v1}/organizations/${encodeURIComponent(organizationId)}/ai_features` as const,
};
