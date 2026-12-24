import { Fragment } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';

import { ReportFrame } from './report-frame';
import { ReportGrid } from './report-grid';
import { ReportHeader } from './report-header';
import { PaginationBand } from './report-pagination';

/** How many placeholder columns and rows stand in for the table. */
const SKELETON_COLUMNS = 5;
const SKELETON_ROWS = 10;

interface CellSkeletonProps {
  row: number;
  column: number;
}

/**
 * A placeholder bar for one cell while a page is read, its width varied by
 * where the cell sits so the rows do not read as one block. Used by the table's
 * loading rows and by the page skeleton.
 *
 * @param props.row - The cell's row, counted from 0.
 * @param props.column - The cell's column, counted from 0.
 */
export function CellSkeleton({ row, column }: Readonly<CellSkeletonProps>) {
  return (
    <AkSkeleton
      className="block rounded-xs"
      height="19px"
      width={`${55 + ((row * 17 + column * 29) % 40)}%`}
    />
  );
}

const _skeletonColumn = createAkTableColumns<{ id: string }>();

const _SKELETON_COLUMNS = Array.from({ length: SKELETON_COLUMNS }, (_, index) =>
  _skeletonColumn.display({
    id: `column-${index}`,
    header: () => (
      <div className="px-4.25 py-2.5">
        <AkSkeleton className="block rounded-xs" height="19px" width="60%" />
      </div>
    ),
    cell: ({ row }) => <CellSkeleton row={row.index} column={index} />,
  })
);

const _SKELETON_ROWS = Array.from({ length: SKELETON_ROWS }, (_, index) => ({
  id: `loading-${index}`,
}));

/** The table, its header cells and rows and the pagination band, as the loaded report draws them. */
function _TableSkeleton() {
  return (
    <div className="flex flex-col" data-test-report-table-skeleton>
      <ReportGrid
        isWide={false}
        columns={_SKELETON_COLUMNS}
        data={_SKELETON_ROWS}
        getRowId={(row) => row.id}
        aria-hidden="true"
      />

      <PaginationBand data-test-report-pagination-skeleton>
        <div className="flex h-full items-center gap-3">
          <AkSkeleton className="block rounded-xs" width="104px" height="19px" />

          <AkSkeleton className="block h-7.5 rounded-sm" width="64px" />

          <AkSkeleton className="block rounded-xs" width="96px" height="19px" />
        </div>

        <div className="flex h-full items-center gap-3">
          <AkSkeleton className="block h-7.5 rounded-sm" width="88px" />

          <AkSkeleton className="block h-7.5 rounded-sm" width="72px" />
        </div>
      </PaginationBand>
    </div>
  );
}

/**
 * The body of a report while it loads: the card with the toolbar (Selected
 * Columns, Advanced Filters, the Table and Chart switch) and the table, laid
 * out in the same frame, card, toolbar and cells as the loaded report.
 */
export function ReportBodySkeleton() {
  return (
    <ReportFrame data-test-report-loading>
      <section className="rounded-sm border border-border bg-background">
        <div className="flex flex-wrap items-center gap-3 p-3.5">
          <AkSkeleton className="block h-7 rounded-sm" width="168px" />

          <AkSkeleton className="block h-7 rounded-sm" width="160px" />

          <span aria-hidden="true" className="flex-1" />

          <AkSkeleton className="block h-7.5 rounded-sm" width="153px" />
        </div>

        <div className="px-3.5 pb-3.5">
          <_TableSkeleton />
        </div>
      </section>
    </ReportFrame>
  );
}

interface ReportPageSkeletonProps {
  /** The page between Generate and the report, for a saved report. */
  parent?: { label: string; to: '/dashboard/reports/saved' };
  testId?: string;
}

/**
 * A whole report page while it loads, made of the real header and body frames:
 * breadcrumb, title, the question, the saved state and the buttons, then the
 * body's toolbar, table and pagination.
 *
 * @param props.parent - The saved reports crumb, for a saved report.
 * @param props.testId - A test hook for the page that shows it.
 */
export function ReportPageSkeleton({ parent, testId }: Readonly<ReportPageSkeletonProps>) {
  return (
    <div
      className="flex min-h-full flex-col"
      data-test-report-page-skeleton
      {...(testId ? { [testId]: '' } : {})}
    >
      <ReportHeader
        crumb={<AkSkeleton className="block rounded-xs" width="160px" height="19px" />}
        parent={parent}
        title={<AkSkeleton className="block rounded-xs" width="320px" height="31px" />}
        query={<AkSkeleton className="block rounded-xs" width="420px" height="19px" />}
        saveState={undefined}
        meta={<AkSkeleton className="block rounded-xs" width="240px" height="20px" />}
        actions={
          <Fragment>
            <AkSkeleton className="block h-9 rounded-sm" width="135px" />

            <AkSkeleton className="block h-9 rounded-sm" width="169px" />

            <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-neutral-300" />

            <AkSkeleton className="block size-9 rounded-sm" width="36px" />
          </Fragment>
        }
      />

      <ReportBodySkeleton />
    </div>
  );
}
