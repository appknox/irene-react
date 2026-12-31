import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import { AkTypography } from '@irene/ui/ak-typography';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';
import type { ApiRaspThreatPage } from '@irene/api/services/rasp';
import type { AkTableColumn } from '@irene/ui/ak-table/helpers';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { RASP_THREATS_PAGE_SIZES, useThreatsSearch } from '../use-threats-search';

/** Props for `ThreatList`. */
interface ThreatListProps<T extends { id: string }> {
  list: 'events' | 'devices';
  query: UseQueryResult<ApiRaspThreatPage<T>>;
  columns: Array<AkTableColumn<T>>;
  onOpen: (id: string) => void;
}

/**
 * Why a list is empty: the filters match nothing, the range holds nothing, or
 * nothing was ever detected, which only the longest range can say.
 */
function ThreatListEmpty({ list }: Readonly<{ list: 'events' | 'devices' }>) {
  const { search, range, clearFilters } = useThreatsSearch();
  const picture = <ProjectListEmpty aria-hidden className="mb-4" />;
  const { app, platform, severity, detection, query } = search;

  if (app || platform || severity || detection || query) {
    return (
      <RaspEmptyState
        picture={picture}
        title={akMT(`rasp.threats.${list}.noneMatch`)}
        action={
          <AkButton variant="outlined" color="neutral" size="sm" onClick={clearFilters}>
            {akMT('rasp.threats.filters.clear')}
          </AkButton>
        }
      />
    );
  }

  return range === '30d' ? (
    <RaspEmptyState
      picture={picture}
      title={akMT(`rasp.threats.${list}.emptyTitle`)}
      hint={akMT(`rasp.threats.${list}.emptyHint`)}
    />
  ) : (
    <RaspEmptyState
      picture={picture}
      title={akMT(`rasp.threats.nothingIn.${range}`)}
      hint={akMT('rasp.threats.nothingInHint')}
    />
  );
}

/**
 * One page of events or of devices, and the bar that turns it. A row and its
 * Details button both open the drawer.
 *
 * @param props.list - Which list it is.
 * @param props.query - The page's read.
 * @param props.columns - The table's columns.
 * @param props.onOpen - Opens the row whose `id` it is given.
 */
export function ThreatList<T extends { id: string }>({
  list,
  query,
  columns,
  onOpen,
}: Readonly<ThreatListProps<T>>) {
  const { search, changePage } = useThreatsSearch();
  const { limit = RASP_THREATS_PAGE_SIZES[0], offset = 0 } = search;
  const caption = akMT(`rasp.threats.${list}.caption`);
  const { data } = query;

  if (query.isPending) {
    return (
      <div role="status">
        <span className="sr-only">{akMT(`rasp.threats.${list}.loading`)}</span>

        <TableSkeleton columns={columns} caption={caption} className="min-w-240" />
      </div>
    );
  }

  if (!data) {
    return <RaspErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }

  if (data.count === 0) {
    return <ThreatListEmpty list={list} />;
  }

  const turnPage = (page: { limit: number; offset: number }) =>
    changePage(page, search.until ?? data.until);

  return (
    <>
      <AkTable
        columns={columns}
        data={data.results}
        caption={caption}
        getRowId={(row) => row.id}
        onRowClick={(row) => onOpen(row.id)}
        className="min-w-240"
        hoverable
      />

      {!data.countIsExact && (
        <AkTypography variant="body2" color="textSecondary" className="px-4 pt-3">
          {akMT('rasp.threats.limited', { count: formatRaspCount(data.count) })}
        </AkTypography>
      )}

      <AkPagination
        className="mt-0 rounded-none"
        totalItems={data.count}
        limit={limit}
        offset={offset}
        itemPerPageOptions={RASP_THREATS_PAGE_SIZES}
        tableItemLabel={akMT(`rasp.threats.${list}.label`)}
        perPageLabel={akMT('recordPerPage')}
        onPageChange={turnPage}
        onItemPerPageChange={({ limit: size }) => turnPage({ limit: size, offset: 0 })}
      />
    </>
  );
}
