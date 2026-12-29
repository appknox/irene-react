import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import {
  OrganizationService,
  type ApiOrganizationMemberListRequest,
  type ApiOrganizationTeamListRequest,
} from '@irene/api/services/organization';

import { ProfileService } from '@irene/api/services/profile';
import { ProjectService, type ApiProjectAccessListRequest } from '@irene/api/services/project';

/** The page a profile's own lists are read by. */
export interface ProfileListRequest {
  limit: number;
  offset?: number;
}

/** The cache keys for everything one project's settings screen reads. */
export const projectSettingsKeys = {
  all: () => ['project-settings'] as const,

  proxy: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'proxy', String(profileId)] as const,

  apiScanOptions: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'api-scan-options', String(profileId)] as const,

  apiScanAutomation: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'api-scan-automation', String(profileId)] as const,

  teamsAll: (projectId: number | string) =>
    [...projectSettingsKeys.all(), 'teams', String(projectId)] as const,

  teams: (projectId: number | string, params: ApiProjectAccessListRequest) =>
    [...projectSettingsKeys.teamsAll(projectId), params] as const,

  collaboratorsAll: (projectId: number | string) =>
    [...projectSettingsKeys.all(), 'collaborators', String(projectId)] as const,

  collaborators: (projectId: number | string, params: ApiProjectAccessListRequest) =>
    [...projectSettingsKeys.collaboratorsAll(projectId), params] as const,

  addableTeams: (projectId: number | string, params: ApiOrganizationTeamListRequest) =>
    [...projectSettingsKeys.all(), 'addable-teams', String(projectId), params] as const,

  members: (organizationId: number | string, params: ApiOrganizationMemberListRequest) =>
    [...projectSettingsKeys.all(), 'members', organizationId, params] as const,

  user: (organizationId: number | string, userId: number | string) =>
    [...projectSettingsKeys.all(), 'user', organizationId, userId] as const,

  profile: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'profile', String(profileId)] as const,

  vulnerabilityPreferences: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'vulnerability-preferences', String(profileId)] as const,

  vaNotifEmailsAll: (profileId: number | string) =>
    [...projectSettingsKeys.all(), 'va-notif-emails', String(profileId)] as const,

  vaNotifEmails: (profileId: number | string, params: ProfileListRequest) =>
    [...projectSettingsKeys.vaNotifEmailsAll(profileId), params] as const,
};

/**
 * Builds the query for the proxy a project's dynamic scans are routed through.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @returns Query options resolving to the proxy.
 */
export const proxySettingsOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.proxy(profileId),
    queryFn: () => ProfileService.getProxySettings(profileId),
    enabled: profileId !== '',
  });

/**
 * Builds the query for the hosts an API capture is limited to.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @returns Query options resolving to the filters.
 */
export const apiScanFiltersOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.apiScanOptions(profileId),
    queryFn: () => ProfileService.getApiScanOptions(profileId),
    enabled: profileId !== '',
  });

/**
 * Builds the query for whether an API scan follows a dynamic scan on its own.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @returns Query options resolving to the preference.
 */
export const apiScanAutomationOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.apiScanAutomation(profileId),
    queryFn: () => ProfileService.getApiScanAutomation(profileId),
    enabled: profileId !== '',
  });

/**
 * Builds the query for a page of the teams with access to a project.
 *
 * @param organizationId - The organization the project belongs to, empty before one is selected.
 * @param projectId - The project to read access for.
 * @param params - The page size and offset.
 * @returns Query options resolving to the teams on the page, and the total count.
 */
export const projectTeamsOptions = (
  organizationId: number | string,
  projectId: number | string,
  params: ApiProjectAccessListRequest
) =>
  queryOptions({
    queryKey: projectSettingsKeys.teams(projectId, params),
    queryFn: () => ProjectService.getProjectTeams(organizationId, projectId, params),
    enabled: organizationId !== '' && projectId !== '',
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for a page of the people with access to a project directly.
 *
 * @param organizationId - The organization the project belongs to, empty before one is selected.
 * @param projectId - The project to read access for.
 * @param params - The page size and offset.
 * @returns Query options resolving to the collaborators on the page, and the total count.
 */
export const projectCollaboratorsOptions = (
  organizationId: number | string,
  projectId: number | string,
  params: ApiProjectAccessListRequest
) =>
  queryOptions({
    queryKey: projectSettingsKeys.collaborators(projectId, params),
    queryFn: () => ProjectService.getProjectCollaborators(organizationId, projectId, params),
    enabled: organizationId !== '' && projectId !== '',
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for the teams that may still be given access to a project.
 *
 * The teams already on it are left out by the server, so a team added in the
 * drawer leaves the list once it is read again.
 *
 * @param organizationId - The organization to read teams from, empty before one is selected.
 * @param projectId - The project whose teams are left out.
 * @param params - The page size, offset, and the text to filter names by.
 * @returns Query options resolving to the teams on the page, and the total count.
 */
export const addableTeamsOptions = (
  organizationId: number | string,
  projectId: number | string,
  params: ApiOrganizationTeamListRequest
) =>
  queryOptions({
    queryKey: projectSettingsKeys.addableTeams(projectId, params),
    queryFn: () => OrganizationService.getOrganizationTeams(organizationId, params),
    enabled: organizationId !== '' && projectId !== '',
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for the people the add-collaborator drawer picks from.
 *
 * Everyone in the organization is offered, including those who already have
 * access: the server has no filter for the ones that do.
 *
 * @param organizationId - The organization to read members from, empty before one is selected.
 * @param params - The page size, offset, and the text to filter names by.
 * @returns Query options resolving to the members on the page, and the total count.
 */
export const organizationMembersOptions = (
  organizationId: number | string,
  params: ApiOrganizationMemberListRequest
) =>
  queryOptions({
    queryKey: projectSettingsKeys.members(organizationId, params),
    queryFn: () => OrganizationService.getOrganizationMembers(organizationId, params),
    enabled: organizationId !== '',
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for one account of an organization.
 *
 * The member list names an account by id alone, so the drawer reads each one
 * here. Held for as long as the cache does: a name and an address do not change
 * while the drawer is open, and a page revisited draws from what was read.
 *
 * @param organizationId - The organization the account belongs to.
 * @param userId - The account to read.
 * @returns Query options resolving to the account.
 */
export const organizationUserOptions = (organizationId: number | string, userId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.user(organizationId, userId),
    queryFn: () => OrganizationService.getOrganizationUser(organizationId, userId),
    enabled: organizationId !== '',
    staleTime: Infinity,
  });

/**
 * Builds the query for a project's profile, which carries its analysis settings.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @returns Query options resolving to the profile.
 */
export const profileOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.profile(profileId),
    queryFn: () => ProfileService.getProfile(profileId),
    enabled: profileId !== '',
  });

/**
 * Builds the query for the severities a profile overrides vulnerabilities to.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @returns Query options resolving to every override the profile holds.
 */
export const vulnerabilityPreferencesOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: projectSettingsKeys.vulnerabilityPreferences(profileId),
    queryFn: () => ProfileService.getVulnerabilityPreferences(profileId),
    enabled: profileId !== '',
  });

/**
 * Builds the query for the addresses told when a scan of the project finishes.
 *
 * @param profileId - The project's active profile, empty before the project loads.
 * @param params - The page size and offset.
 * @returns Query options resolving to the addresses on the page, and the total count.
 */
export const vaNotifEmailsOptions = (profileId: number | string, params: ProfileListRequest) =>
  queryOptions({
    queryKey: projectSettingsKeys.vaNotifEmails(profileId, params),
    queryFn: () => ProfileService.getVaNotifEmails(profileId, params),
    enabled: profileId !== '',
  });
