import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import {
  SbomService,
  type SbomComponentListQuery,
  type SbomInventoryListParams,
  type SbomInventoryProjectsParams,
  type SbomPageParams,
  type SbomProjectListParams,
  type SbomReportType,
} from '@irene/api/services/sbom';

import { isAbortedRequest } from '@irene/api/utils/errors';
import { INVENTORY_MIN_SEARCH_LENGTH } from '@/features/sbom/utils/list-params';

type Id = number | string;

/** The cache keys for the SBOM screens. */
export const sbomKeys = {
  all: () => ['sbom'] as const,
  projects: (params: SbomProjectListParams) => [...sbomKeys.all(), 'projects', params] as const,
  project: (projectId: Id) => [...sbomKeys.all(), 'project', String(projectId)] as const,
  projectFiles: (projectId: Id, params: SbomPageParams) =>
    [...sbomKeys.all(), 'project-files', String(projectId), params] as const,
  file: (fileId: Id) => [...sbomKeys.all(), 'file', String(fileId)] as const,
  scanSummary: (projectId: Id, fileId: Id) =>
    [...sbomKeys.all(), 'scan-summary', String(projectId), String(fileId)] as const,
  fileComponents: (fileId: Id, query: SbomComponentListQuery) =>
    [...sbomKeys.all(), 'file-components', String(fileId), query] as const,
  aiSummary: (fileId: Id) => [...sbomKeys.all(), 'ai-summary', String(fileId)] as const,
  component: (componentId: Id) => [...sbomKeys.all(), 'component', String(componentId)] as const,
  dependencies: (componentId: Id, params: SbomPageParams) =>
    [...sbomKeys.all(), 'dependencies', String(componentId), params] as const,
  parents: (componentId: Id) => [...sbomKeys.all(), 'parents', String(componentId)] as const,
  vulnerabilities: (componentId: Id, params: SbomPageParams) =>
    [...sbomKeys.all(), 'vulnerabilities', String(componentId), params] as const,
  fileReports: (fileId: Id) => [...sbomKeys.all(), 'file-reports', String(fileId)] as const,
  sampleReport: () => [...sbomKeys.all(), 'sample-report'] as const,
  inventory: (params: SbomInventoryListParams) => [...sbomKeys.all(), 'inventory', params] as const,
  inventoryProjects: (componentId: Id, params: SbomInventoryProjectsParams) =>
    [...sbomKeys.all(), 'inventory-projects', String(componentId), params] as const,
};

/* Every list keeps its page while the next loads, so a table does not flash back to skeleton rows. */

/** A page of the apps with an SBOM. */
export const sbomProjectsQuery = (params: SbomProjectListParams) =>
  queryOptions({
    queryKey: sbomKeys.projects(params),
    queryFn: ({ signal }) => SbomService.listProjects(params, signal),
    placeholderData: keepPreviousData,
  });

/** One app with an SBOM. */
export const sbomProjectQuery = (projectId: Id) =>
  queryOptions({
    queryKey: sbomKeys.project(projectId),
    queryFn: ({ signal }) => SbomService.getProject(projectId, signal),
  });

/** A page of an app's scans. */
export const sbomProjectFilesQuery = (projectId: Id, params: SbomPageParams) =>
  queryOptions({
    queryKey: sbomKeys.projectFiles(projectId, params),
    queryFn: ({ signal }) => SbomService.listProjectFiles(projectId, params, signal),
    placeholderData: keepPreviousData,
  });

/** One scan. */
export const sbomFileQuery = (fileId: Id) =>
  queryOptions({
    queryKey: sbomKeys.file(fileId),
    queryFn: ({ signal }) => SbomService.getFile(fileId, signal),
  });

/** The component counts of a scan. */
export const sbomScanSummaryQuery = (projectId: Id, fileId: Id) =>
  queryOptions({
    queryKey: sbomKeys.scanSummary(projectId, fileId),
    queryFn: ({ signal }) => SbomService.getScanSummary(projectId, fileId, signal),
  });

/** A page of a scan's components, narrowed by whichever filters are set. */
export const sbomFileComponentsQuery = (fileId: Id, query: SbomComponentListQuery) =>
  queryOptions({
    queryKey: sbomKeys.fileComponents(fileId, query),
    queryFn: ({ signal }) => SbomService.listFileComponents(fileId, query, signal),
    placeholderData: keepPreviousData,
  });

/**
 * The AI-BOM counts of a scan. A scan the server cannot summarise answers
 * `null` rather than failing, so the page falls back to the SBOM alone.
 */
export const sbomAiSummaryQuery = (fileId: Id) =>
  queryOptions({
    queryKey: sbomKeys.aiSummary(fileId),
    queryFn: async ({ signal }) => {
      try {
        return await SbomService.getAiSummary(fileId, signal);
      } catch (error) {
        // A cancelled request is not a failed summary, so it is left to the query to drop.
        if (isAbortedRequest(error)) {
          throw error;
        }

        return null;
      }
    },
  });

/** One component. */
export const sbomComponentQuery = (componentId: Id) =>
  queryOptions({
    queryKey: sbomKeys.component(componentId),
    queryFn: ({ signal }) => SbomService.getComponent(componentId, signal),
  });

/** A page of the components one component depends on. */
export const sbomDependenciesQuery = (componentId: Id, params: SbomPageParams) =>
  queryOptions({
    queryKey: sbomKeys.dependencies(componentId, params),
    queryFn: ({ signal }) => SbomService.listComponentDependencies(componentId, params, signal),
    placeholderData: keepPreviousData,
  });

/** The components that depend on one component. */
export const sbomParentsQuery = (componentId: Id) =>
  queryOptions({
    queryKey: sbomKeys.parents(componentId),
    queryFn: ({ signal }) => SbomService.listComponentParents(componentId, signal),
  });

/** A page of the vulnerabilities found on one component. */
export const sbomVulnerabilitiesQuery = (componentId: Id, params: SbomPageParams) =>
  queryOptions({
    queryKey: sbomKeys.vulnerabilities(componentId, params),
    queryFn: ({ signal }) => SbomService.listVulnerabilityAudits(componentId, params, signal),
    placeholderData: keepPreviousData,
  });

/** The reports of one scan. */
export const sbomFileReportsQuery = (fileId: Id) =>
  queryOptions({
    queryKey: sbomKeys.fileReports(fileId),
    queryFn: ({ signal }) => SbomService.listFileReports(fileId, signal),
  });

/** The sample report every account can open. */
export const sbomSampleReportQuery = () =>
  queryOptions({
    queryKey: sbomKeys.sampleReport(),
    queryFn: ({ signal }) => SbomService.getSampleReport(signal),
  });

/**
 * A page of components across every app. Nothing is asked below three
 * characters; the screen shows its search prompt instead of listing everything.
 */
export const sbomInventoryQuery = (params: SbomInventoryListParams) =>
  queryOptions({
    queryKey: sbomKeys.inventory(params),
    queryFn: ({ signal }) => SbomService.listInventory(params, signal),
    enabled: params.q.trim().length >= INVENTORY_MIN_SEARCH_LENGTH,
    placeholderData: keepPreviousData,
  });

/** A page of the apps holding one component, or of their past scans with `history`. */
export const sbomInventoryProjectsQuery = (componentId: Id, params: SbomInventoryProjectsParams) =>
  queryOptions({
    queryKey: sbomKeys.inventoryProjects(componentId, params),
    queryFn: ({ signal }) => SbomService.listInventoryProjects(componentId, params, signal),
    placeholderData: keepPreviousData,
  });

/**
 * Asks the server to build a report of one type. Only the scan's report list
 * is read again, which is where the new state shows; the websocket carries the
 * progress from there.
 *
 * @param fileId - The scan the report is of.
 */
export function useGenerateSbomReport(fileId: Id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reportId, type }: { reportId: Id; type: SbomReportType }) =>
      SbomService.generateReport(reportId, type),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sbomKeys.fileReports(fileId) }),
  });
}

/** Asks where a finished report can be downloaded; the screen opens the address it gets. */
export const useDownloadSbomReport = () =>
  useMutation({
    mutationFn: ({ reportId, type }: { reportId: Id; type: SbomReportType }) =>
      SbomService.getReportDownloadUrl(reportId, type),
  });

/** Starts an export of one inventory component's apps; answers the export in the server's shape. */
export const useExportInventoryComponent = () =>
  useMutation({
    mutationFn: (componentId: Id) => SbomService.exportInventoryComponent(componentId),
  });

/** Asks for the SBOM feature to be switched on for the account. */
export const useRequestSbomFeature = () =>
  useMutation({ mutationFn: () => SbomService.requestFeature() });
