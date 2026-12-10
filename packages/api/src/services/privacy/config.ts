import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for the privacy module endpoints. */
export const PrivacyEndpoints = {
  /** The apps the module reports on, one row per project. */
  projects: () => `${API_NAMESPACES.v2}/privacy_project` as const,

  /** One app's privacy record, which the detail tabs hang off. */
  project: (id: number | string) =>
    `${API_NAMESPACES.v2}/privacy_project/${encodeURIComponent(id)}` as const,

  /** The report for one file, which is created against the file rather than the report list. */
  fileReport: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/privacy_report` as const,

  /** Asks the server to build the PDF for a report that already exists. */
  generateReport: (reportId: number | string) =>
    `${API_NAMESPACES.v2}/privacy_reports/${encodeURIComponent(reportId)}/pdf/generate` as const,

  /** The short-lived link the built PDF is downloaded from. */
  reportDownloadUrl: (reportId: number | string) =>
    `${API_NAMESPACES.v2}/privacy_reports/${encodeURIComponent(reportId)}/pdf/download_url` as const,

  /** What the organization counts as personally identifiable information. */
  piiSettings: () => `${API_NAMESPACES.v2}/privacy_pii_settings` as const,

  /** One organization's PII settings, by the id the server gave them. */
  piiSetting: (id: number | string) =>
    `${API_NAMESPACES.v2}/privacy_pii_settings/${encodeURIComponent(id)}` as const,

  /** Says the reader has now seen everything new on an app. */
  markProjectSeen: (id: number | string) =>
    `${API_NAMESPACES.v2}/privacy_project/${encodeURIComponent(id)}/mark_seen` as const,

  /** Whether the tracker scan for a file has run, and under which request id. */
  trackerRequest: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/tracker_request` as const,

  /** The trackers one tracker scan found. */
  trackerData: (requestId: number | string) =>
    `${API_NAMESPACES.v2}/tracker_request/${encodeURIComponent(requestId)}/tracker_data` as const,

  /** Whether the permission scan for a file has run, and under which request id. */
  permissionRequest: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/permission_request` as const,

  /** The dangerous permissions one permission scan found. */
  permissionData: (requestId: number | string) =>
    `${API_NAMESPACES.v2}/permission_request/${encodeURIComponent(requestId)}/permission_data` as const,

  /** Whether the PII scan for a file has run, and under which request id. */
  piiRequest: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/pii_request` as const,

  /** The personal data one PII scan found. */
  piiData: (requestId: number | string) =>
    `${API_NAMESPACES.v2}/pii_request/${encodeURIComponent(requestId)}/pii_data` as const,

  /** Says the reader has now seen one category of personal data. */
  markPiiTypeSeen: (requestId: number | string) =>
    `${API_NAMESPACES.v2}/pii_request/${encodeURIComponent(requestId)}/pii_data/mark_seen` as const,

  /** Whether the server-location scan for a file has run, and under which request id. */
  geoRequest: (fileId: number | string) =>
    `${API_NAMESPACES.v2}/files/${encodeURIComponent(fileId)}/geo_request` as const,

  /** The server locations one scan found. */
  geoData: (requestId: number | string) =>
    `${API_NAMESPACES.v2}/geo_request/${encodeURIComponent(requestId)}/geo_data` as const,

  /** Asks support to turn the privacy module on for this organization. */
  featureRequest: () => `${API_NAMESPACES.v2}/feature_request/privacy_module` as const,

  /** Which server locations the organization treats as a concern. */
  geoSettings: () => `${API_NAMESPACES.v2}/privacy_geo_settings` as const,

  /** One organization's server-location settings, by the id the server gave them. */
  geoSetting: (id: number | string) =>
    `${API_NAMESPACES.v2}/privacy_geo_settings/${encodeURIComponent(id)}` as const,
};
