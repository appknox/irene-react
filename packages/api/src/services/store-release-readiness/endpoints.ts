import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the store release readiness scans, their findings and their PDF reports. */
export const StoreReleaseReadinessEndpoints = {
  /** The account's scans, one page at a time. */
  scans: () => `${API_NAMESPACES.v2}/store-release-readiness/scans` as const,

  /** One scan, which also carries its findings. */
  scan: (id: number | string) =>
    `${API_NAMESPACES.v2}/store-release-readiness/scans/${encodeURIComponent(id)}` as const,

  /** One finding of a scan. */
  finding: (id: number | string) =>
    `${API_NAMESPACES.v2}/store-release-readiness/findings/${encodeURIComponent(id)}` as const,

  /** PUT marks a finding as overridden, with the reason for it. */
  findingOverride: (id: number | string) =>
    `${API_NAMESPACES.v2}/store-release-readiness/findings/${encodeURIComponent(id)}/override` as const,

  /** The report of the store readiness scan run on one file. */
  fileReport: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/store_readiness_report` as const,

  /** POST starts building a report's PDF. */
  reportGenerate: (id: number | string) =>
    `${API_NAMESPACES.v2}/store-release-readiness/reports/${encodeURIComponent(id)}/pdf/generate` as const,

  /** GET answers with where a finished PDF can be downloaded from. */
  reportDownloadUrl: (id: number | string) =>
    `${API_NAMESPACES.v2}/store-release-readiness/reports/${encodeURIComponent(id)}/pdf/download_url` as const,

  /** POST tells support the account wants the feature switched on. */
  featureRequest: () => `${API_NAMESPACES.v2}/feature_request/store_release_readiness` as const,
};
