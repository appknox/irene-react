import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { getAkPaginationState } from '@irene/ui/ak-pagination/helpers';
import { AkTable } from '@irene/ui/ak-table';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';
import type { RaspAppListItem } from '@irene/api/services/rasp';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RASP_APPS_PAGE_SIZES } from '@/features/rasp/utils/app-list';

import { RASP_APP_COLUMNS } from './apps-columns';

/** The list of apps before it has arrived: its real headings over five placeholder rows. */
export function RaspAppsTableSkeleton() {
  return (
    <div role="status" data-test-rasp-apps-loading>
      <span className="sr-only">{akMT('rasp.apps.list.loading')}</span>

      <TableSkeleton
        columns={RASP_APP_COLUMNS}
        caption={akMT('rasp.apps.list.tableCaption')}
        className="min-w-280"
      />
    </div>
  );
}

/** Props for `RaspAppsTable`. */
interface RaspAppsTableProps {
  apps: RaspAppListItem[];
  limit: number;
  offset: number;
  onPageChange: (page: { limit: number; offset: number }) => void;
}

/**
 * One page of the apps that match the search and the filters, and the bar that
 * turns it. A page past the last one, as an old link may name, is the last one.
 *
 * @param props.apps - Every app that matches, in order.
 * @param props.limit - How many a page holds.
 * @param props.offset - How many apps come before this page.
 * @param props.onPageChange - Called with the page asked for.
 */
export function RaspAppsTable({ apps, limit, offset, onPageChange }: Readonly<RaspAppsTableProps>) {
  const page = getAkPaginationState({
    totalItems: apps.length,
    limit,
    offset,
    itemPerPageOptions: RASP_APPS_PAGE_SIZES,
  });

  if (apps.length === 0) {
    return (
      <RaspEmptyState
        picture={<ProjectListEmpty aria-hidden className="mb-4" />}
        title={akMT('rasp.apps.list.noResultsTitle')}
        hint={akMT('rasp.apps.list.noResultsHint')}
      />
    );
  }

  return (
    <div data-test-rasp-apps-table>
      <AkTable
        columns={RASP_APP_COLUMNS}
        data={apps.slice(page.offset, page.offset + page.limit)}
        caption={akMT('rasp.apps.list.tableCaption')}
        getRowId={(app) => app.id}
        className="min-w-280"
      />

      <AkPagination
        className="mt-0 rounded-none"
        totalItems={apps.length}
        limit={page.limit}
        offset={page.offset}
        itemPerPageOptions={RASP_APPS_PAGE_SIZES}
        tableItemLabel={akMT('rasp.apps.list.paginationLabel')}
        perPageLabel={akMT('recordPerPage')}
        onPageChange={onPageChange}
        onItemPerPageChange={onPageChange}
      />
    </div>
  );
}
