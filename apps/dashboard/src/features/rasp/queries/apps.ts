import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import {
  RaspService,
  type ApiRaspAppBuildsRequest,
  type ApiRaspBuildRow,
} from '@irene/api/services/rasp';

import { raspKeys } from '@/features/rasp/queries/keys';

/** How often a build is read while the wrapper works on it. */
export const RASP_BUILD_POLL_MS = 1000;

/**
 * How many times a build is read before the page stops waiting: two minutes at
 * one read a second, as the console it replaces waited.
 */
export const RASP_BUILD_POLL_LIMIT = 120;

/** How often a list of builds is read while the wrapper works on one of them. */
const RASP_BUILDS_REFRESH_MS = 5000;

/** The build states the wrapper does not leave. */
const SETTLED_BUILD_STATUSES = new Set(['ok', 'warn', 'failed']);

/**
 * Whether the wrapper is done with a build, whichever way it ended.
 *
 * @param build - The build.
 * @returns True once it succeeded, warned or failed.
 */
export const isRaspBuildSettled = (build: Pick<ApiRaspBuildRow, 'status'>) =>
  SETTLED_BUILD_STATUSES.has(build.status);

/**
 * How long the build query waits before reading again: a second while the
 * wrapper works on the build, and never once it settled or the reads ran out.
 *
 * @param query - The build query, as the cache holds it.
 * @returns The wait in milliseconds, or false to stop.
 */
export function raspBuildPollInterval({
  state,
}: Readonly<{ state: { data?: ApiRaspBuildRow; dataUpdateCount: number } }>) {
  const isWaiting = !state.data || !isRaspBuildSettled(state.data);

  return isWaiting && state.dataUpdateCount < RASP_BUILD_POLL_LIMIT ? RASP_BUILD_POLL_MS : false;
}

/** The cache keys of the Apps section, beneath the organization's RASP root. */
export const raspAppsKeys = {
  app: (organizationId: string, appId: string) =>
    [...raspKeys.apps(organizationId), appId] as const,
  appOverview: (organizationId: string, appId: string) =>
    [...raspAppsKeys.app(organizationId, appId), 'overview'] as const,
  appBuilds: (organizationId: string, appId: string, request: ApiRaspAppBuildsRequest) =>
    [...raspAppsKeys.app(organizationId, appId), 'builds', request] as const,
  appSettings: (organizationId: string, appId: string) =>
    [...raspAppsKeys.app(organizationId, appId), 'settings'] as const,
  appKeys: (organizationId: string, appId: string) =>
    [...raspAppsKeys.app(organizationId, appId), 'keys'] as const,
  appCapabilities: (organizationId: string, appId: string) =>
    [...raspAppsKeys.app(organizationId, appId), 'capabilities'] as const,
  build: (organizationId: string, buildId: string) =>
    [...raspKeys.all(organizationId), 'builds', buildId] as const,
};

/**
 * Builds the query for one app's latest build, policy, licence and window of
 * events, joined by the server.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @returns Query options resolving to the overview.
 */
export const raspAppOverviewOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppsKeys.appOverview(organizationId, appId),
    queryFn: () => RaspService.getAppOverview(organizationId, appId),
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for one page of an app's builds, newest first. The page on
 * screen stays until the next one arrives, and is read again while the wrapper
 * works on a build it shows.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @param request - The state the builds are in, and the page.
 * @returns Query options resolving to the page and how many builds there are.
 */
export const raspAppBuildsOptions = (
  organizationId: string,
  appId: string,
  request: ApiRaspAppBuildsRequest
) =>
  queryOptions({
    queryKey: raspAppsKeys.appBuilds(organizationId, appId, request),
    queryFn: () => RaspService.getAppBuilds(organizationId, appId, request),
    enabled: Boolean(organizationId && appId),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) =>
      state.data?.items.every(isRaspBuildSettled) === false && RASP_BUILDS_REFRESH_MS,
  });

/**
 * Builds the query for an app's settings.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @returns Query options resolving to the settings.
 */
export const raspAppSettingsOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppsKeys.appSettings(organizationId, appId),
    queryFn: async () => (await RaspService.getAppSettings(organizationId, appId)).settings,
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for the API keys of an app that work, newest first.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app.
 * @returns Query options resolving to the keys.
 */
export const raspAppKeysOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppsKeys.appKeys(organizationId, appId),
    queryFn: async () => (await RaspService.getAppKeys(organizationId, appId)).keys,
    enabled: Boolean(organizationId),
  });

/**
 * Builds the query for what an app may claim: its capability catalog, every
 * entry unverified until a versioned manifest is published.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app, empty while none is chosen.
 * @returns Query options resolving to the catalog.
 */
export const raspAppCapabilitiesOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspAppsKeys.appCapabilities(organizationId, appId),
    queryFn: () => RaspService.getCapabilities(organizationId, appId),
    enabled: Boolean(organizationId && appId),
  });

/**
 * Builds the query that follows one build while the wrapper works on it.
 *
 * It is read every second until the build settles, and gives up after
 * `RASP_BUILD_POLL_LIMIT` reads; the page then says the build did not settle in
 * time rather than waiting on.
 *
 * @param organizationId - The organization whose console it is.
 * @param buildId - The build, empty while none was started.
 * @returns Query options resolving to the build.
 */
export const raspBuildOptions = (organizationId: string, buildId: string) =>
  queryOptions({
    queryKey: raspAppsKeys.build(organizationId, buildId),
    queryFn: async () => (await RaspService.getBuild(organizationId, buildId)).build,
    enabled: Boolean(organizationId && buildId),
    staleTime: 0,
    refetchInterval: raspBuildPollInterval,
  });
