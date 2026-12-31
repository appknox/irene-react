import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import {
  RaspService,
  type ApiRaspThreatListRequest,
  type ApiRaspThreatScope,
} from '@irene/api/services/rasp';

import { raspKeys } from '@/features/rasp/queries/keys';

/** How often what Threat Center shows is read again. */
const THREATS_REFRESH_MS = 20_000;

/** How many devices the Overview calls the riskiest. */
const RISKIEST_DEVICES = 4;

/** The cache key every Threat Center read sits beneath, which refreshes them all. */
export const raspThreatsKey = (organizationId: string) =>
  [...raspKeys.all(organizationId), 'threat-center'] as const;

/** The cache key of one read. */
const threatKey = (organizationId: string, read: string, params: object | string) =>
  [...raspThreatsKey(organizationId), read, params] as const;

/** What every read here shares: it waits for the organization, and is read again as it ages. */
const whileOpen = (organizationId: string) => ({
  enabled: Boolean(organizationId),
  refetchInterval: THREATS_REFRESH_MS,
});

/** Builds the query for the figures, and those of the period before. */
export const raspThreatSummaryOptions = (organizationId: string, scope: ApiRaspThreatScope) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'summary', scope),
    queryFn: () => RaspService.getThreatSummary(organizationId, scope),
  });

/** Builds the query for the detections by severity, per hour or per day. */
export const raspThreatChartOptions = (organizationId: string, scope: ApiRaspThreatScope) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'chart', scope),
    queryFn: () => RaspService.getThreatChart(organizationId, scope),
  });

/** Builds the query for the detections seen most. */
export const raspTopDetectionsOptions = (organizationId: string, scope: ApiRaspThreatScope) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'top-detections', scope),
    queryFn: async () => (await RaspService.getTopDetections(organizationId, scope)).results,
  });

/** Builds the query for the apps, or their versions, with the most detections. */
export const raspTopAppsOptions = (
  organizationId: string,
  params: ApiRaspThreatScope & { by: 'app' | 'version' }
) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'top-apps', params),
    queryFn: async () => (await RaspService.getTopApps(organizationId, params)).results,
  });

/** Builds the query for the detections that rose in the last 24 hours, whatever the range. */
export const raspThreatPatternsOptions = (
  organizationId: string,
  { app_id, platform }: ApiRaspThreatScope
) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'patterns', { app_id, platform }),
    queryFn: async () =>
      (await RaspService.getThreatPatterns(organizationId, { app_id, platform })).results,
  });

/** Builds the query for how the installs did in the last 24 hours, whatever the range. */
export const raspThreatHealthOptions = (
  organizationId: string,
  { app_id, platform }: ApiRaspThreatScope
) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'health', { app_id, platform }),
    queryFn: () => RaspService.getThreatHealth(organizationId, { app_id, platform }),
  });

/** Builds the query for a page of events. The page on screen stays until the next one arrives. */
export const raspThreatEventsOptions = (organizationId: string, params: ApiRaspThreatListRequest) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'events', params),
    queryFn: () => RaspService.getThreatEvents(organizationId, params),
    placeholderData: keepPreviousData,
  });

/** Builds the query for a page of devices. The page on screen stays until the next one arrives. */
export const raspThreatDevicesOptions = (
  organizationId: string,
  params: ApiRaspThreatListRequest
) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'devices', params),
    queryFn: () => RaspService.getThreatDevices(organizationId, params),
    placeholderData: keepPreviousData,
  });

/** Builds the query for the few devices of highest risk, which also counts every device. */
export const raspRiskiestDevicesOptions = (organizationId: string, scope: ApiRaspThreatScope) =>
  queryOptions({
    ...whileOpen(organizationId),
    queryKey: threatKey(organizationId, 'riskiest', scope),
    queryFn: () =>
      RaspService.getThreatDevices(organizationId, { ...scope, limit: RISKIEST_DEVICES }),
  });

/** Builds the query for one event with the phone's own message. */
export const raspThreatEventOptions = (organizationId: string, id: string) =>
  queryOptions({
    queryKey: threatKey(organizationId, 'event', id),
    queryFn: () => RaspService.getThreatEvent(organizationId, id),
    enabled: Boolean(organizationId && id),
  });

/** Builds the query for one device. */
export const raspThreatDeviceOptions = (organizationId: string, id: string) =>
  queryOptions({
    queryKey: threatKey(organizationId, 'device', id),
    queryFn: () => RaspService.getThreatDevice(organizationId, id),
    enabled: Boolean(organizationId && id),
  });
