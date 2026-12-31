import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { RaspService, type RaspDeliveryStatus } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the integrations and what they delivered are read again. */
const REFRESH_MS = 10_000;

/** The cache key every read of the integrations sits beneath, which refreshes them all. */
export const raspIntegrationsKey = (organizationId: string) =>
  [...raspKeys.all(organizationId), 'integrations'] as const;

/** The cache key of what one integration delivered. */
const deliveredKey = (organizationId: string, integrationId: string) =>
  [...raspIntegrationsKey(organizationId), 'one', integrationId] as const;

/** Builds the query for every integration, with its settings and its status. */
export const raspIntegrationsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: [...raspIntegrationsKey(organizationId), 'list'],
    queryFn: async () => (await RaspService.getIntegrations(organizationId)).integrations,
    enabled: Boolean(organizationId),
    refetchInterval: REFRESH_MS,
  });

/** Builds the query for an integration's last 24 hours. */
export const raspIntegrationSummaryOptions = (organizationId: string, integrationId: string) =>
  queryOptions({
    queryKey: [...deliveredKey(organizationId, integrationId), 'summary'],
    queryFn: () => RaspService.getIntegrationSummary(organizationId, integrationId),
    enabled: Boolean(organizationId),
    refetchInterval: REFRESH_MS,
  });

/** Builds the query for a made-up event as an integration gets it. */
export const raspIntegrationSampleOptions = (organizationId: string, integrationId: string) =>
  queryOptions({
    queryKey: [...deliveredKey(organizationId, integrationId), 'sample'],
    queryFn: () => RaspService.getIntegrationSample(organizationId, integrationId),
    enabled: Boolean(organizationId),
  });

/** Builds the query for a page of an integration's deliveries. */
export const raspDeliveriesOptions = (
  organizationId: string,
  integrationId: string,
  page: { status?: RaspDeliveryStatus; limit: number; offset: number }
) =>
  queryOptions({
    queryKey: [...deliveredKey(organizationId, integrationId), 'deliveries', page],
    queryFn: () => RaspService.getDeliveries(organizationId, integrationId, page),
    enabled: Boolean(organizationId),
    refetchInterval: REFRESH_MS,
    placeholderData: keepPreviousData,
  });

/** Builds the query for one delivery, with the event as it is sent. */
export const raspDeliveryOptions = (
  organizationId: string,
  integrationId: string,
  deliveryId: string
) =>
  queryOptions({
    queryKey: [...deliveredKey(organizationId, integrationId), 'delivery', deliveryId],
    queryFn: () => RaspService.getDelivery(organizationId, integrationId, deliveryId),
    enabled: Boolean(organizationId),
    refetchInterval: REFRESH_MS,
  });
