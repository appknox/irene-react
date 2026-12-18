import { queryOptions } from '@tanstack/react-query';

import { RaspService, type ApiRaspEventsRequest } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the events and the patterns are read again while a Threats tab shows them. */
const THREATS_REFRESH_MS = 20_000;

/** How many events a page of the stream holds. */
export const RASP_EVENTS_PAGE_SIZE = 100;

/** The windows, in hours, the patterns are clustered over. */
export const RASP_PATTERN_WINDOWS = [24, 72, 168] as const;

/** A window, in hours, the patterns are clustered over. */
export type RaspPatternWindow = (typeof RASP_PATTERN_WINDOWS)[number];

/** The severities the event stream is filtered by, most severe first. */
export const RASP_EVENT_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;

/** A severity the event stream is filtered by. */
export type RaspEventSeverity = (typeof RASP_EVENT_SEVERITIES)[number];

/** The filters of the event stream, as the Events tab reads them from its address. */
export interface RaspEventFilters {
  app?: string;
  threat?: string;
  severity?: RaspEventSeverity;
  cursor?: string;
}

/** The cache keys of the Threats section, beneath the organization's RASP root. */
export const raspThreatsKeys = {
  events: (organizationId: string, filters: RaspEventFilters) =>
    [...raspKeys.all(organizationId), 'events', 'page', filters] as const,
  event: (organizationId: string, eventId: string) =>
    [...raspKeys.all(organizationId), 'events', 'one', eventId] as const,
  patterns: (organizationId: string, windowHours: RaspPatternWindow) =>
    [...raspKeys.all(organizationId), 'patterns', windowHours] as const,
};

/**
 * Builds the query for one page of the event stream, newest first, narrowed by
 * the filters. It is read again every 20 seconds, as the console it replaces
 * read it.
 *
 * @param organizationId - The organization whose console it is.
 * @param filters - The app, threat, severity and cursor of the page.
 * @returns Query options resolving to the page, its total and the next cursor.
 */
export const raspEventsOptions = (organizationId: string, filters: RaspEventFilters) => {
  const params: ApiRaspEventsRequest = {
    app_id: filters.app,
    threat_id: filters.threat,
    severity: filters.severity,
    cursor: filters.cursor,
    limit: RASP_EVENTS_PAGE_SIZE,
  };

  return queryOptions({
    queryKey: raspThreatsKeys.events(organizationId, filters),
    queryFn: () => RaspService.getEvents(organizationId, params),
    enabled: Boolean(organizationId),
    refetchInterval: THREATS_REFRESH_MS,
  });
};

/**
 * Builds the query for the one event a link names, so the link opens that
 * event even when it is not on the page of the stream shown.
 *
 * @param organizationId - The organization whose console it is.
 * @param eventId - The event's wire id, empty when the link names none.
 * @returns Query options resolving to the event as stored.
 */
export const raspEventOptions = (organizationId: string, eventId: string) =>
  queryOptions({
    queryKey: raspThreatsKeys.event(organizationId, eventId),
    queryFn: () => RaspService.getEvent(organizationId, eventId),
    enabled: Boolean(organizationId && eventId),
  });

/**
 * Builds the query for the patterns clustered from a window of events. It is
 * read again every 20 seconds.
 *
 * @param organizationId - The organization whose console it is.
 * @param windowHours - How many hours of events are clustered.
 * @returns Query options resolving to the patterns, the threshold and how they were labelled.
 */
export const raspPatternsOptions = (organizationId: string, windowHours: RaspPatternWindow) =>
  queryOptions({
    queryKey: raspThreatsKeys.patterns(organizationId, windowHours),
    queryFn: () => RaspService.getPatterns(organizationId, windowHours),
    enabled: Boolean(organizationId),
    refetchInterval: THREATS_REFRESH_MS,
  });
