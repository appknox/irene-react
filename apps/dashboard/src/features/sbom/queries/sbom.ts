import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {
  SbomService,
  type SbomComponent,
  type SbomComponentListQuery,
  type SbomInventoryListParams,
  type SbomInventoryProjectsParams,
  type SbomPageParams,
  type SbomProjectListParams,
  type SbomReportType,
} from '@irene/api/services/sbom';

import { isAbortedRequest } from '@irene/api/utils/errors';
import { INVENTORY_MIN_SEARCH_LENGTH } from '@/features/sbom/utils/list-params';

import { sbomKeys } from './keys';

type Id = number | string;

export { sbomKeys };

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

/** How many roots the dependency tree reads at a time. */
export const SBOM_TREE_ROOT_PAGE_SIZE = 25;

/** How many dependencies of one component the tree reads at a time. */
export const SBOM_TREE_CHILD_PAGE_SIZE = 15;

/*
  The tree is read once for each visit to the page: it goes stale only when the
  scan is pushed, is kept until the page is left, and is not read again behind
  the user's back when the network returns.
*/
const TREE_CACHE = { staleTime: Infinity, gcTime: Infinity, refetchOnReconnect: false } as const;

/** Where the next page starts: after every item read so far, until the count is reached. */
function nextTreeOffset(last: { count: number; items: unknown[] }, pages: { items: unknown[] }[]) {
  const loaded = pages.reduce((total, page) => total + page.items.length, 0);

  return last.items.length > 0 && loaded < last.count ? loaded : undefined;
}

/** The roots of a scan's dependency tree, which `type: 1` asks for. */
export const sbomTreeRootsQuery = (fileId: Id) =>
  infiniteQueryOptions({
    queryKey: sbomKeys.treeRoots(fileId),
    queryFn: ({ signal, pageParam }) =>
      SbomService.listFileComponents(
        fileId,
        { type: 1, limit: SBOM_TREE_ROOT_PAGE_SIZE, offset: pageParam },
        signal
      ),
    initialPageParam: 0,
    getNextPageParam: nextTreeOffset,
    ...TREE_CACHE,
  });

/**
 * The dependencies of one component in the tree. A component under several
 * parents is read once.
 */
export const sbomTreeChildrenQuery = (componentId: Id) =>
  infiniteQueryOptions({
    queryKey: sbomKeys.treeChildren(componentId),
    queryFn: ({ signal, pageParam }) =>
      SbomService.listComponentDependencies(
        componentId,
        { limit: SBOM_TREE_CHILD_PAGE_SIZE, offset: pageParam },
        signal
      ),
    initialPageParam: 0,
    getNextPageParam: nextTreeOffset,
    ...TREE_CACHE,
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

/**
 * One component. It does not go stale: the details and insights routes read it on
 * each opening, and leaving the page drops it.
 */
export const sbomComponentQuery = (componentId: Id) =>
  queryOptions({
    queryKey: sbomKeys.component(componentId),
    queryFn: ({ signal }) => SbomService.getComponent(componentId, signal),
    staleTime: Infinity,
  });

/** A page of the components one component depends on. */
export const sbomDependenciesQuery = (componentId: Id, params: SbomPageParams) =>
  queryOptions({
    queryKey: sbomKeys.dependencies(componentId, params),
    queryFn: ({ signal }) => SbomService.listComponentDependencies(componentId, params, signal),
    placeholderData: keepPreviousData,
  });

/** How many parents of a component are asked for at a time. */
const PARENT_PAGE_SIZE = 100;

/**
 * Every component that depends on one component. The server pages them, and the
 * parent in an address can be on any page, so they are read to the last.
 */
export const sbomParentsQuery = (componentId: Id) =>
  queryOptions({
    queryKey: sbomKeys.parents(componentId),
    queryFn: async ({ signal }) => {
      const parents: SbomComponent[] = [];
      let hasMore = true;

      while (hasMore) {
        const { count, items } = await SbomService.listComponentParents(
          componentId,
          { limit: PARENT_PAGE_SIZE, offset: parents.length },
          signal
        );

        parents.push(...items);
        /* An empty page ends the reading, as a count that is never reached would not. */
        hasMore = items.length > 0 && parents.length < count;
      }

      return parents;
    },
  });

/** How many of a component's vulnerabilities are read first, and how many at most. */
const FIRST_VULNERABILITIES = 100;
const MAX_VULNERABILITIES = 500;

/**
 * The vulnerabilities found on one component as one list: the first hundred,
 * then, when there are more, the rest in one request, up to five hundred.
 *
 * It is read each time a page that shows it is opened, and not again behind the
 * user's back while the page stays open.
 */
export const sbomAllVulnerabilitiesQuery = (componentId: Id) =>
  queryOptions({
    queryKey: sbomKeys.allVulnerabilities(componentId),
    queryFn: async ({ signal }) => {
      const { count, items } = await SbomService.listVulnerabilityAudits(
        componentId,
        { limit: FIRST_VULNERABILITIES, offset: 0 },
        signal
      );

      const missing = Math.min(count, MAX_VULNERABILITIES) - items.length;

      if (missing <= 0) {
        return items;
      }

      const rest = await SbomService.listVulnerabilityAudits(
        componentId,
        { limit: missing, offset: items.length },
        signal
      );

      return [...items, ...rest.items];
    },
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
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
