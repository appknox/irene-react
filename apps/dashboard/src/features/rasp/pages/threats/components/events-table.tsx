import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEventRow } from '@irene/api/services/rasp';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspSeverityChip, RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { shortenRaspDigest } from '@/features/rasp/utils/format';

import { raspReactionOf } from '../utils';

const eventColumn = createAkTableColumns<ApiRaspEventRow>();

/**
 * The stream's columns. The threat is a button that opens the event's detail,
 * pressed while that event is the one shown.
 *
 * @param selectedId - The event whose detail is shown.
 * @param onSelect - Shows an event's detail.
 * @returns The columns.
 */
const eventColumns = (selectedId: string | undefined, onSelect: (eventId: string) => void) =>
  eventColumn.columns([
    eventColumn.accessor('timestamp', {
      header: () => akMT('rasp.threats.events.columns.time'),
      meta: { width: '22%' },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} />,
    }),

    eventColumn.accessor('threatId', {
      header: () => akMT('rasp.threats.events.columns.threat'),
      meta: { width: '30%' },
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <RaspSeverityChip severity={row.original.severity} />

          <AkButton
            variant="text"
            size="xs"
            className="h-auto px-0 font-mono break-all"
            aria-pressed={row.original.eventId === selectedId}
            onClick={() => onSelect(row.original.eventId)}
            data-test-rasp-event-select={row.original.eventId}
          >
            {row.original.threatId}
          </AkButton>
        </div>
      ),
    }),

    eventColumn.accessor('appId', {
      header: () => akMT('rasp.threats.events.columns.where'),
      meta: { width: '30%' },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <AkTypography tag="span" variant="body2" breakWord>
            {row.original.appId}
          </AkTypography>

          <AkTypography
            tag="span"
            variant="body2"
            color="textSecondary"
            className="font-mono"
            title={row.original.installId}
          >
            {shortenRaspDigest(row.original.installId, 14)}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {row.original.providerId
              ? `${row.original.osVersion} · ${row.original.providerId}`
              : row.original.osVersion}
          </AkTypography>
        </div>
      ),
    }),

    eventColumn.accessor('action', {
      header: () => akMT('rasp.threats.events.columns.reaction'),
      meta: { width: '18%' },
      cell: ({ getValue }) => <RaspStatusChip {...raspReactionOf(getValue())} />,
    }),
  ]);

/** Props for `RaspEventsTable`. */
interface RaspEventsTableProps {
  events: ApiRaspEventRow[];
  selectedId: string | undefined;
  onSelect: (eventId: string) => void;
}

/**
 * One page of the event stream, newest first: when, which threat at which
 * severity, on which app, install and OS, and what the policy did on the
 * device. Choosing a row shows its detail beside the table.
 *
 * @param props.events - The complete events of the page, already filtered.
 * @param props.selectedId - The event whose detail is shown.
 * @param props.onSelect - Shows an event's detail.
 */
export function RaspEventsTable({ events, selectedId, onSelect }: Readonly<RaspEventsTableProps>) {
  const columns = useMemo(() => eventColumns(selectedId, onSelect), [selectedId, onSelect]);

  return (
    <AkTable
      columns={columns}
      data={events}
      caption={akMT('rasp.threats.events.tableCaption')}
      getRowId={(event) => event.eventId}
      onRowClick={(event) => onSelect(event.eventId)}
      hoverable
      data-test-rasp-events-table
      emptyState={
        <RaspEmptyState
          title={akMT('rasp.threats.events.emptyTitle')}
          hint={akMT('rasp.threats.events.emptyHint')}
        />
      }
    />
  );
}
