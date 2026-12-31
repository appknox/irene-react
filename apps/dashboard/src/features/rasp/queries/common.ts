import { queryOptions } from '@tanstack/react-query';

import { RaspService, toRaspAppListItem, type ApiRaspAppRow } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/**
 * Builds the query for the signed-in member as rasp-api sees them: tenant,
 * role and the scopes of the session.
 *
 * Held for a minute, as the console it replaces held it: the scopes change
 * only when the member's role does.
 *
 * @param organizationId - The organization whose console it is, empty until one is selected.
 * @returns Query options resolving to the member.
 */
export const raspMeOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspKeys.me(organizationId),
    queryFn: () => RaspService.getMe(organizationId),
    enabled: Boolean(organizationId),
    staleTime: 60_000,
  });

/**
 * Builds the query for the apps enrolled in the organization, and whether each
 * was wrapped or built with the SDK.
 *
 * @param organizationId - The organization whose console it is, empty until one is selected.
 * @returns Query options resolving to the apps.
 */
export const raspAppsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspKeys.apps(organizationId),
    queryFn: async () => (await RaspService.getApps(organizationId)).apps,
    enabled: Boolean(organizationId),
  });

/** Outside the query options, so the rows are converted again only when they change. */
const toRaspAppList = (rows: ApiRaspAppRow[]) => rows.map(toRaspAppListItem);

/**
 * Builds the query for the list of apps: the read of `raspAppsOptions`, shared
 * with every page that asks for the enrolled apps, as the list shows them.
 *
 * @param organizationId - The organization whose console it is, empty until one is selected.
 * @returns Query options resolving to the apps the list shows.
 */
export const raspAppListOptions = (organizationId: string) =>
  queryOptions({ ...raspAppsOptions(organizationId), select: toRaspAppList });

/**
 * Builds the query for the organization's protection profiles, which a build
 * pins and a policy starts from.
 *
 * @param organizationId - The organization whose console it is, empty until one is selected.
 * @returns Query options resolving to the profiles.
 */
export const raspProfilesOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspKeys.profiles(organizationId),
    queryFn: async () => (await RaspService.getProfiles(organizationId)).profiles,
    enabled: Boolean(organizationId),
  });
