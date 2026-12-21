import { API_NAMESPACES } from '@irene/api/namespaces';

import type { SbomReportType } from './types';

const V2 = API_NAMESPACES.v2;

/** An id is encoded because 'sample' and other non-numeric ids are legal path segments. */
const id = (value: number | string) => encodeURIComponent(value);

/** Paths for the SBOM (software composition analysis) endpoints. */
export const SbomEndpoints = {
  /** Apps with an SBOM; also the drill-down root for their scans. */
  projects: () => `${V2}/sb_projects` as const,
  project: (projectId: number | string) => `${V2}/sb_projects/${id(projectId)}` as const,

  /** The scans of one app. */
  projectFiles: (projectId: number | string) =>
    `${V2}/sb_projects/${id(projectId)}/sb_files` as const,
  file: (fileId: number | string) => `${V2}/sb_files/${id(fileId)}` as const,
  scanSummary: (projectId: number | string, fileId: number | string) =>
    `${V2}/sb_projects/${id(projectId)}/sb_files/${id(fileId)}/summary` as const,

  /** The components of one scan. */
  fileComponents: (fileId: number | string) =>
    `${V2}/sb_files/${id(fileId)}/sb_file_components` as const,
  aiSummary: (fileId: number | string) =>
    `${V2}/sb_files/${id(fileId)}/sb_file_components/ai_summary` as const,

  /** One component. The server names this resource in the singular. */
  component: (componentId: number | string) => `${V2}/sb_file_component/${id(componentId)}` as const,
  componentDependencies: (componentId: number | string) =>
    `${V2}/sb_file_component/${id(componentId)}/dependencies` as const,
  componentParents: (componentId: number | string) =>
    `${V2}/sb_file_component/${id(componentId)}/parents` as const,
  vulnerabilityAudits: (componentId: number | string) =>
    `${V2}/sb_file_component/${id(componentId)}/sb_vulnerability_audits` as const,

  fileReports: (fileId: number | string) => `${V2}/sb_files/${id(fileId)}/sb_reports` as const,

  /** One report. 'sample' is the id of the sample report. */
  report: (reportId: number | string) => `${V2}/sb_reports/${id(reportId)}` as const,
  reportGenerate: (reportId: number | string, type: SbomReportType) =>
    `${V2}/sb_reports/${id(reportId)}/${type}/generate` as const,
  reportDownloadUrl: (reportId: number | string, type: SbomReportType) =>
    `${V2}/sb_reports/${id(reportId)}/${type}/download_url` as const,

  /** Components across every app. */
  inventory: () => `${V2}/sb_components` as const,
  inventoryExport: (componentId: number | string) =>
    `${V2}/sb_components/${id(componentId)}/export` as const,
  inventoryProjects: (componentId: number | string) =>
    `${V2}/sb_components/${id(componentId)}/sb_projects` as const,

  /** Where an account without the feature asks for it. */
  featureRequest: () => `${V2}/feature_request/sbom` as const,
};
