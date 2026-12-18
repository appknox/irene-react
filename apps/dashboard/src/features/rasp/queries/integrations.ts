import { queryOptions } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the sinks and an open delivery log are read again, as the console it replaces did. */
const SINK_REFRESH_MS = 10_000;

/** The cache keys of the Integrations section, beneath the organization's RASP root. */
export const raspIntegrationsKeys = {
  sinks: (organizationId: string) => [...raspKeys.all(organizationId), 'integrations'] as const,
  deliveries: (organizationId: string, integrationId: string, state: string) =>
    [...raspIntegrationsKeys.sinks(organizationId), integrationId, 'deliveries', state] as const,
  reports: (organizationId: string) => [...raspKeys.all(organizationId), 'reports'] as const,
};

/**
 * Builds the query for where events go besides the console, each sink with its
 * state, counts and last error. It is read again every 10 seconds.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the sinks.
 */
export const raspSinksOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspIntegrationsKeys.sinks(organizationId),
    queryFn: async () => (await RaspService.getIntegrations(organizationId)).integrations,
    enabled: Boolean(organizationId),
    refetchInterval: SINK_REFRESH_MS,
  });

/**
 * Builds the query for the first page of one sink's outbox, narrowed to a
 * delivery state, with the count in every state. It is read again every 10
 * seconds while the log is open.
 *
 * @param organizationId - The organization whose console it is.
 * @param integrationId - The sink.
 * @param state - The delivery state to narrow to; empty for every state.
 * @returns Query options resolving to the deliveries and the counts.
 */
export const raspDeliveriesOptions = (
  organizationId: string,
  integrationId: string,
  state: string
) =>
  queryOptions({
    queryKey: raspIntegrationsKeys.deliveries(organizationId, integrationId, state),
    queryFn: () => RaspService.getDeliveries(organizationId, integrationId, state),
    enabled: Boolean(organizationId && integrationId),
    refetchInterval: SINK_REFRESH_MS,
  });

/**
 * Builds the query for the scheduled reports.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to the reports.
 */
export const raspReportsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspIntegrationsKeys.reports(organizationId),
    queryFn: async () => (await RaspService.getReports(organizationId)).reports,
    enabled: Boolean(organizationId),
  });
