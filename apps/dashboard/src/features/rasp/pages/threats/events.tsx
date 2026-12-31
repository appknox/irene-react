import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspThreatEventsOptions } from '@/features/rasp/queries/threats';

import { eventColumns } from './components/list-columns';
import { ThreatList } from './components/threat-list';
import { RASP_THREATS_PAGE_SIZES, useThreatsSearch } from './use-threats-search';

/** The Events tab: every event that matches the range and the filters. */
export function RaspThreatEventsPage() {
  const { search, scope, ofApp, openDrawer } = useThreatsSearch();

  const events = useQuery(
    raspThreatEventsOptions(useRaspOrganizationId(), {
      ...scope,
      severity: search.severity,
      detection: search.detection,
      search: search.query,
      limit: search.limit ?? RASP_THREATS_PAGE_SIZES[0],
      offset: search.offset,
      until: search.until,
    })
  );

  const open = useMemo(() => (event: string) => openDrawer({ event }), [openDrawer]);
  const columns = useMemo(() => eventColumns(open, { withApp: !ofApp }), [open, ofApp]);

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
      <ThreatList list="events" query={events} columns={columns} onOpen={open} />
    </section>
  );
}
