import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ApiRaspAppRow, ApiRaspEventRow } from '@irene/api/services/rasp';

import {
  RASP_EVENT_SEVERITIES,
  raspEventOptions,
  raspEventsOptions,
  type RaspEventFilters,
  type RaspEventSeverity,
} from '@/features/rasp/queries/threats';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspEventsDigestOptions } from '@/features/rasp/queries/apps';
import { raspAppsOptions } from '@/features/rasp/queries/common';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspEventDetail } from './components/event-detail';
import { RaspEventsAlerts } from './components/events-alerts';
import { RaspEventsFilter, type RaspFilterOption } from './components/events-filter';
import { RaspEventsPanel } from './components/events-panel';
import { RaspEventsTiles } from './components/events-tiles';
import { RaspThreatsHeader } from './components/threats-header';
import { isRaspRenderableEvent, partitionRaspEvents } from './utils';

/** The Events tab's address: the stream's filters, its cursor and the event a link opens. */
export interface RaspThreatsSearch extends RaspEventFilters {
  event?: string;
}

/**
 * The apps the stream can be narrowed to, once each, with every platform the
 * app is enrolled on.
 *
 * @param apps - The enrolled apps.
 * @returns The app filter's choices.
 */
function appOptionsOf(apps: ApiRaspAppRow[]): RaspFilterOption[] {
  const platforms = new Map<string, string[]>();

  for (const app of apps) {
    platforms.set(app.appId, [...(platforms.get(app.appId) ?? []), app.platform]);
  }

  return [...platforms].map(([appId, onPlatforms]) => ({
    value: appId,
    label: `${appId} · ${onPlatforms.join(', ')}`,
  }));
}

/**
 * The event shown beside the stream, in the order the console it replaces
 * chose it: the linked event when it is the one chosen, else the chosen row,
 * else the linked event, else the newest row.
 *
 * @param rows - The complete events of the page that match the severity.
 * @param selectedId - The event chosen.
 * @param linked - The event a link named, when it is complete.
 * @returns The event to show, undefined when there is none.
 */
/**
 * Whether a filter's value is a severity the stream is filtered by.
 *
 * @param value - The value chosen.
 * @returns True for critical, high, medium and low.
 */
const isEventSeverity = (value: string | undefined): value is RaspEventSeverity =>
  RASP_EVENT_SEVERITIES.some((severity) => severity === value);

const detailOf = (rows: ApiRaspEventRow[], selectedId?: string, linked?: ApiRaspEventRow) =>
  (linked?.eventId === selectedId ? linked : undefined) ??
  rows.find((row) => row.eventId === selectedId) ??
  linked ??
  rows[0];

/**
 * The Events tab of Threats: what the devices reported, newest first, and what
 * the policy did about each on the device, with one event's detail beside it.
 *
 * The address carries the filters, the cursor and a linked event, so a link
 * reproduces the investigation; changing a filter returns to the first page,
 * since a cursor belongs to the filters it was minted under. The page and the
 * digest are read again every 20 and 30 seconds.
 *
 * @param props.search - The tab's address, from the route.
 */
export function RaspThreatEventsPage({ search }: Readonly<{ search: RaspThreatsSearch }>) {
  const organizationId = useRaspOrganizationId();
  const navigate = useNavigate({ from: '/dashboard/rasp/threats/' });
  const [selectedId, setSelectedId] = useState(search.event);

  const { event: linkedId, ...filters } = search;
  const apps = useQuery(raspAppsOptions(organizationId));
  const events = useQuery(raspEventsOptions(organizationId, filters));
  const linked = useQuery(raspEventOptions(organizationId, linkedId ?? ''));
  const digest = useQuery(raspEventsDigestOptions(organizationId));

  const { complete, incomplete } = useMemo(
    () => partitionRaspEvents(events.data?.events ?? []),
    [events.data]
  );

  /* The server filters by severity too; the page holds to it as the console it replaces did. */
  const rows = complete.filter(
    (row) => !filters.severity || row.severity.toLowerCase() === filters.severity
  );

  const linkedEvent = linked.data?.event;
  const linkedRow = isRaspRenderableEvent(linkedEvent) ? linkedEvent : undefined;
  const threats = [...new Set(complete.map((row) => row.threatId))].sort();

  const detail = detailOf(rows, selectedId, linkedRow);

  const setFilters = (next: Omit<RaspEventFilters, 'cursor'>) =>
    void navigate({ search: { ...search, ...next, cursor: undefined }, replace: true });

  const select = useCallback((eventId: string) => setSelectedId(eventId), []);

  return (
    <RaspPage>
      <RaspThreatsHeader freshness={raspFreshnessOf(events, digest)} />

      <RaspEventsAlerts
        incomplete={incomplete}
        isLinkedEventIncomplete={Boolean(linkedEvent) && !linkedRow}
        linkedEventError={linked.error}
      />

      <RaspEventsTiles digest={digest} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RaspEventsPanel
          events={events}
          rows={rows}
          selectedId={detail?.eventId}
          onSelect={select}
          hasCursor={Boolean(filters.cursor)}
          onPage={(cursor) => void navigate({ search: { ...search, cursor } })}
          filters={
            <>
              <RaspEventsFilter
                id="rasp-events-app"
                label={akMT('rasp.threats.events.appLabel')}
                anyLabel={akMT('rasp.threats.events.allApps')}
                value={filters.app}
                options={appOptionsOf(apps.data ?? [])}
                onChange={(app) => setFilters({ app })}
              />

              <RaspEventsFilter
                id="rasp-events-threat"
                label={akMT('rasp.threats.events.threatLabel')}
                anyLabel={akMT('rasp.threats.events.anyThreat')}
                value={filters.threat}
                options={threats.map((threat) => ({ value: threat, label: threat }))}
                onChange={(threat) => setFilters({ threat })}
              />

              <RaspEventsFilter
                id="rasp-events-severity"
                label={akMT('rasp.threats.events.severityLabel')}
                anyLabel={akMT('rasp.threats.events.anySeverity')}
                value={filters.severity}
                options={RASP_EVENT_SEVERITIES.map((severity) => ({
                  value: severity,
                  label: akMT(`rasp.common.severity.${severity}`),
                }))}
                onChange={(severity) =>
                  setFilters({ severity: isEventSeverity(severity) ? severity : undefined })
                }
              />
            </>
          }
        />

        <RaspEventDetail event={detail} />
      </div>
    </RaspPage>
  );
}
