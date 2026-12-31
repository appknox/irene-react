import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { RaspService, type ApiRaspPageRequest } from '@irene/api/services/rasp';
import { raspAppsKeys } from '@/features/rasp/queries/apps';

/** The cache keys of an app's Policy tab, beneath the app's own. */
export const raspAppPolicyKeys = {
  all: (organizationId: string, appId: string) =>
    [...raspAppsKeys.app(organizationId, appId), 'policy-tab'] as const,
  live: (organizationId: string, appId: string) =>
    [...raspAppPolicyKeys.all(organizationId, appId), 'live'] as const,
  responses: (organizationId: string, appId: string) =>
    [...raspAppPolicyKeys.all(organizationId, appId), 'responses'] as const,
  versions: (organizationId: string, appId: string, page: ApiRaspPageRequest) =>
    [...raspAppPolicyKeys.all(organizationId, appId), 'versions', page] as const,
  activity: (organizationId: string, appId: string, page: ApiRaspPageRequest) =>
    [...raspAppPolicyKeys.all(organizationId, appId), 'activity', page] as const,
};

/**
 * Builds the query for what is live of an app's policy, and what waits.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @returns Query options resolving to the live version and the requests.
 */
export const raspAppPolicyOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppPolicyKeys.live(organizationId, appId),
    queryFn: () => RaspService.getAppPolicy(organizationId, appId),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for what each protection of an app does.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @returns Query options resolving to the responses and their version.
 */
export const raspPolicyResponsesOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppPolicyKeys.responses(organizationId, appId),
    queryFn: () => RaspService.getPolicyResponses(organizationId, appId),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for a page of an app's policy versions.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @param page - Which page.
 * @returns Query options resolving to the versions, newest first.
 */
export const raspPolicyVersionsOptions = (
  organizationId: string,
  appId: string,
  page: ApiRaspPageRequest
) =>
  queryOptions({
    queryKey: raspAppPolicyKeys.versions(organizationId, appId, page),
    queryFn: () => RaspService.getPolicyVersions(organizationId, appId, page),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for a page of what was asked about an app's policy.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @param page - Which page.
 * @returns Query options resolving to the requests, newest first.
 */
export const raspPolicyActivityOptions = (
  organizationId: string,
  appId: string,
  page: ApiRaspPageRequest
) =>
  queryOptions({
    queryKey: raspAppPolicyKeys.activity(organizationId, appId, page),
    queryFn: () => RaspService.getPolicyActivity(organizationId, appId, page),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  });
