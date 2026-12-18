import { queryOptions } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';
import { readRaspRefusal } from '@/features/rasp/utils/refusal';

/**
 * The cache keys of the Policy section. An app's policy and messages sit
 * beneath that app's key, so refreshing an app reads them again too.
 */
export const raspPolicyKeys = {
  threats: (organizationId: string) => [...raspKeys.all(organizationId), 'threat-catalog'] as const,
  currentPolicy: (organizationId: string, appId: string) =>
    [...raspKeys.apps(organizationId), appId, 'policy'] as const,
  messages: (organizationId: string, appId: string) =>
    [...raspKeys.apps(organizationId), appId, 'messages'] as const,
  localeTable: (organizationId: string, appId: string) =>
    [...raspPolicyKeys.messages(organizationId, appId), 'table'] as const,
  defaultPolicy: (organizationId: string) =>
    [...raspKeys.all(organizationId), 'default-policy'] as const,
};

/**
 * Builds the query for the threat catalog the runtime knows. It changes only
 * with a release of the runtime, so it is read once, as the console it
 * replaces read it.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the threats.
 */
export const raspThreatCatalogOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspPolicyKeys.threats(organizationId),
    queryFn: async () => (await RaspService.getThreats(organizationId)).threats,
    enabled: Boolean(organizationId),
    staleTime: Infinity,
  });

/**
 * Builds the query for an app's live policy, whole: its version, ETag, rollout
 * and document.
 *
 * rasp-api answers 404 `policy_unavailable` for an app that has never had a
 * policy published; that is a state of the app, not a failure, so it resolves
 * to null. Every other refusal stays an error.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app, empty while none is chosen.
 * @returns Query options resolving to the policy, or null when the app has none.
 */
export const raspCurrentPolicyOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspPolicyKeys.currentPolicy(organizationId, appId),
    queryFn: async () => {
      try {
        return await RaspService.getCurrentPolicy(organizationId, appId);
      } catch (error) {
        if (readRaspRefusal(error).reason === 'policy_unavailable') {
          return null;
        }

        throw error;
      }
    },
    enabled: Boolean(organizationId && appId),
  });

/**
 * Builds the query for the texts an app shows on the device, one row per key
 * and language.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app, empty while none is chosen.
 * @returns Query options resolving to the entries.
 */
export const raspMessagesOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspPolicyKeys.messages(organizationId, appId),
    queryFn: async () => (await RaspService.getMessages(organizationId, appId)).entries,
    enabled: Boolean(organizationId && appId),
  });

/**
 * Builds the query for an app's whole locale table, as the wrap embeds it.
 *
 * @param organizationId - The organization whose console it is.
 * @param appId - The app, empty while none is chosen.
 * @returns Query options resolving to the table.
 */
export const raspLocaleTableOptions = (organizationId: string, appId: string) =>
  queryOptions({
    queryKey: raspPolicyKeys.localeTable(organizationId, appId),
    queryFn: () => RaspService.getLocaleTable(organizationId, appId),
    enabled: Boolean(organizationId && appId),
  });

/**
 * Builds the query for the profile newly enrolled apps start on.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the default, or null when none is chosen.
 */
export const raspDefaultPolicyOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspPolicyKeys.defaultPolicy(organizationId),
    queryFn: async () => (await RaspService.getDefaultPolicy(organizationId)).default,
    enabled: Boolean(organizationId),
  });
