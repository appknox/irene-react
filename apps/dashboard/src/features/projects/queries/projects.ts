import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import {
  OrganizationService,
  type ApiOrganizationTeamListRequest,
} from '@irene/api/services/organization';

import {
  ProjectService,
  type ApiProject,
  type ApiProjectListRequest,
} from '@irene/api/services/project';

import { queryClient } from '@irene/api/query-client';
import { FileService } from '@irene/api/services/file';

/** How long a project read for its settings is kept once nothing is reading it. */
const PROJECT_CACHE_MS = 30 * 60_000;

/** How long a project that has been read counts as current. */
const PROJECT_FRESH_MS = 60_000;

/** The cache keys for the projects an organization holds. */
export const projectKeys = {
  all: () => ['projects'] as const,
  listAll: () => [...projectKeys.all(), 'list'] as const,
  detail: (projectId: number | string) => [...projectKeys.all(), 'detail', projectId] as const,
  list: (params: ApiProjectListRequest) => [...projectKeys.listAll(), params] as const,
  teams: (organizationId: number | string, query: string) =>
    [...projectKeys.all(), 'teams', organizationId, query] as const,
  fileRisk: (fileId: number | string) => [...projectKeys.all(), 'file-risk', fileId] as const,
  fileExploitability: (fileId: number | string) =>
    [...projectKeys.all(), 'file-exploitability', fileId] as const,
};

/**
 * Builds the query for a page of projects.
 *
 * The page on screen stays while the next one loads, so narrowing the list
 * does not collapse the table to its skeleton on every keystroke.
 *
 * Read again on every visit: a scan finishes in the background, so a row's
 * scan statuses and severity counts are out of date as soon as the page is left.
 *
 * @param params - The page, the search text, the filters and the sort order.
 * @returns Query options resolving to the projects on the page, and the total count.
 */
export const projectsOptions = (params: ApiProjectListRequest) =>
  queryOptions({
    queryKey: projectKeys.list(params),
    queryFn: () => ProjectService.getProjects(params),
    placeholderData: keepPreviousData,
    refetchOnMount: 'always',
  });

/**
 * Finds a project among the list pages already read.
 *
 * @param projectId - The project to look for.
 * @returns The project, where a page holding it is in the cache.
 */
const projectFromReadLists = (projectId: number | string) => {
  const pages = queryClient.getQueryCache().findAll({ queryKey: projectKeys.listAll() });

  for (const page of pages) {
    const read = page.state.data as { items: ApiProject[] } | undefined;
    const project = read?.items.find((listed) => String(listed.id) === String(projectId));

    if (project !== undefined) {
      return { project, readAt: page.state.dataUpdatedAt };
    }
  }

  return undefined;
};

/**
 * Builds the query for one project, which its settings screen hangs off.
 *
 * Read again on every visit, because the settings tabs write to the project
 * and the header reads the result back.
 *
 * @param projectId - The project to read, empty before the address names one.
 * @returns Query options resolving to the project.
 */
export const projectOptions = (projectId: number | string) => {
  const listed = projectFromReadLists(projectId);

  return queryOptions({
    queryKey: projectKeys.detail(projectId),
    queryFn: () => ProjectService.getProject(projectId),
    enabled: projectId !== '',
    staleTime: PROJECT_FRESH_MS,

    // Held past the default five minutes, so leaving a project's settings and
    // coming back draws what was read before while this reads again behind it.
    gcTime: PROJECT_CACHE_MS,

    /*
      The listing holds the whole project, so a move from it draws the header at
      once. It is dated to when the listing was read, which is what decides
      whether this reads again behind what is already on screen.
    */
    initialData: listed?.project,
    initialDataUpdatedAt: listed?.readAt,
  });
};

/**
 * Builds the query for the teams the team filter offers.
 *
 * @param organizationId - The organization whose teams to read, empty before one is selected.
 * @param params - The page size, and the text to filter team names by.
 * @returns Query options resolving to the teams, which only run once an organization is selected.
 */
export const projectTeamsOptions = (
  organizationId: number | string,
  params: ApiOrganizationTeamListRequest
) =>
  queryOptions({
    queryKey: projectKeys.teams(organizationId, params.q ?? ''),
    queryFn: () => OrganizationService.getOrganizationTeams(organizationId, params),
    enabled: organizationId !== '',
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for one file's finding counts, which the severity column reads.
 *
 * Every row asks for its own, so the counts are kept for as long as the page
 * lives: a reader switching between the card and table views, or paging back,
 * then costs no request at all.
 *
 * @param fileId - The file to count, empty on a project nothing has been uploaded to.
 * @returns Query options resolving to the counts by severity.
 */
export const projectFileRiskOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: projectKeys.fileRisk(fileId),
    queryFn: () => FileService.getFileRisk(fileId),
    enabled: fileId !== '',
    staleTime: Infinity,
  });

/**
 * Builds the query for how exploitable one file's findings are.
 *
 * Only the KnoxIQ card reads it, and only for a file KnoxIQ has graded: a file
 * scanned before KnoxIQ has no grading, and the card draws its findings chart
 * instead. Kept for as long as the page lives, as the risk counts are.
 *
 * @param fileId - The file to read, empty on a project nothing has been uploaded to.
 * @returns Query options resolving to the counts by likelihood.
 */
export const projectFileExploitabilityOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: projectKeys.fileExploitability(fileId),
    queryFn: () => FileService.getFileExploitability(fileId),
    enabled: fileId !== '',
    staleTime: Infinity,
  });
