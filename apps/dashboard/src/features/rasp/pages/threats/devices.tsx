import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspThreatDevicesOptions } from '@/features/rasp/queries/threats';

import { deviceColumns } from './components/list-columns';
import { ThreatList } from './components/threat-list';
import { RASP_THREATS_PAGE_SIZES, useThreatsSearch } from './use-threats-search';

/** The Devices tab: every device that matches the range and the filters. */
export function RaspThreatDevicesPage() {
  const { search, scope, ofApp, openDrawer } = useThreatsSearch();

  const devices = useQuery(
    raspThreatDevicesOptions(useRaspOrganizationId(), {
      ...scope,
      severity: search.severity,
      detection: search.detection,
      search: search.query,
      limit: search.limit ?? RASP_THREATS_PAGE_SIZES[0],
      offset: search.offset,
    })
  );

  const open = useMemo(() => (device: string) => openDrawer({ device }), [openDrawer]);
  const columns = useMemo(() => deviceColumns(open, { withApp: !ofApp }), [open, ofApp]);

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
      <ThreatList list="devices" query={devices} columns={columns} onOpen={open} />
    </section>
  );
}
