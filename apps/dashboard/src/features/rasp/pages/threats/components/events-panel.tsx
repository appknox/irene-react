import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEventRow, ApiRaspEventsPage } from '@irene/api/services/rasp';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RASP_EVENTS_PAGE_SIZE } from '@/features/rasp/queries/threats';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { RaspEventsTable } from './events-table';

/** Props for `RaspEventsPanel`. */
interface RaspEventsPanelProps {
  events: UseQueryResult<ApiRaspEventsPage>;
  rows: ApiRaspEventRow[];
  filters: ReactNode;
  selectedId: string | undefined;
  onSelect: (eventId: string) => void;
  hasCursor: boolean;
  onPage: (cursor: string | undefined) => void;
}

/**
 * The event stream: its filters, one page of events newest first, and the
 * pages. The next page rides the cursor the server minted; the first page
 * drops it.
 *
 * @param props.events - The page query.
 * @param props.rows - The complete events of the page that match the severity.
 * @param props.filters - The filter row.
 * @param props.selectedId - The event whose detail is shown.
 * @param props.onSelect - Shows an event's detail.
 * @param props.hasCursor - Whether a page past the first is shown.
 * @param props.onPage - Opens the page at a cursor, undefined for the first.
 */
export function RaspEventsPanel({
  events,
  rows,
  filters,
  selectedId,
  onSelect,
  hasCursor,
  onPage,
}: Readonly<RaspEventsPanelProps>) {
  const total = events.data?.total ?? rows.length;
  const nextCursor = events.data?.nextCursor;

  return (
    <RaspPanel
      title={akMT('rasp.threats.events.title')}
      note={akMT('rasp.threats.events.note', { total: formatRaspCount(total) })}
    >
      <div className="flex flex-wrap items-end gap-4 px-4 py-3">{filters}</div>

      {events.isPending && <RaspLoadingState />}

      {events.isError && (
        <RaspErrorState error={events.error} onRetry={() => void events.refetch()} />
      )}

      {events.isSuccess && (
        <>
          <RaspEventsTable events={rows} selectedId={selectedId} onSelect={onSelect} />

          <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
            <AkButton
              variant="outlined"
              color="neutral"
              size="sm"
              disabled={!hasCursor}
              onClick={() => onPage(undefined)}
            >
              {akMT('rasp.threats.events.firstPage')}
            </AkButton>

            <AkButton
              variant="outlined"
              color="neutral"
              size="sm"
              disabled={!nextCursor}
              onClick={() => onPage(nextCursor)}
            >
              {akMT('rasp.threats.events.nextPage')}
            </AkButton>

            <AkTypography tag="span" variant="body2" color="textSecondary">
              {events.data.totalKind === 'exact'
                ? akMT('rasp.threats.events.pageCountExact', {
                    size: RASP_EVENTS_PAGE_SIZE,
                    total: formatRaspCount(total),
                  })
                : akMT('rasp.threats.events.pageCount', {
                    size: RASP_EVENTS_PAGE_SIZE,
                    total: formatRaspCount(total),
                  })}
            </AkTypography>
          </div>
        </>
      )}
    </RaspPanel>
  );
}
