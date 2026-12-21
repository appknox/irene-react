import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import {
  OrganizationService,
  type ApiOrganizationTeamListRequest,
} from '@irene/api/services/organization';

import { FileService } from '@irene/api/services/file';
import { ProjectService, type ApiProjectListRequest } from '@irene/api/services/project';

/** The cache keys for the projects an organization holds. */
export const projectKeys = {
  all: () => ['projects'] as const,
  listAll: () => [...projectKeys.all(), 'list'] as const,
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
