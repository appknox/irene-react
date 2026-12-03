import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

import { ReportHeader } from './report-header';
import { PAGINATION_CLASS } from './report-pagination';
import { BODY_CELL, BODY_FRAME, HEAD_CELL } from './table-styles';
import type { ViewColumn } from './state';

/** How many placeholder columns and rows stand in for the table. */
const SKELETON_COLUMNS = 5;
const SKELETON_ROWS = 10;

const _bar = 'block rounded-xs';

interface TableSkeletonRowsProps {
  columns: Array<Pick<ViewColumn, 'field'>>;
  /** The table's pinned-column classes, so a wide table's first column stays put. */
  pinned?: (index: number, background: string) => string;
}

/**
 * The table's body while a page is read: rows of placeholders in the table's
 * own cells, one per column. Used in the table itself and in the page skeleton.
 *
 * @param props.columns - The columns to draw a cell for.
 * @param props.pinned - Classes for the first column of a wide table.
 */
export function TableSkeletonRows({ columns, pinned }: Readonly<TableSkeletonRowsProps>) {
  return Array.from({ length: SKELETON_ROWS }, (_, row) => (
    <tr key={`loading-${row}`} aria-hidden="true">
      {columns.map((column, index) => (
        <td key={column.field} className={cn(BODY_CELL, pinned?.(index, 'bg-background'))}>
          <AkSkeleton
            className={_bar}
            height="19px"
            width={`${55 + ((row * 17 + index * 29) % 40)}%`}
          />
        </td>
      ))}
    </tr>
  ));
}

/** The table, its header cells and rows and the pagination band, as the loaded report draws them. */
function _TableSkeleton() {
  const columns = Array.from({ length: SKELETON_COLUMNS }, (_, index) => ({
    field: `column-${index}`,
  }));

  return (
    <div className="flex flex-col" data-test-report-table-skeleton>
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.field} className={HEAD_CELL}>
                <div className="px-4.25 py-2.5">
                  <AkSkeleton className={_bar} height="19px" width="60%" />
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          <TableSkeletonRows columns={columns} />
        </tbody>
      </table>

      <div className={PAGINATION_CLASS} data-test-report-pagination-skeleton>
        <div className="flex h-full items-center gap-3">
          <AkSkeleton className={_bar} width="104px" height="19px" />

          <AkSkeleton className="block h-7.5 rounded-sm" width="64px" />

          <AkSkeleton className={_bar} width="96px" height="19px" />
        </div>

        <div className="flex h-full items-center gap-3">
          <AkSkeleton className="block h-7.5 rounded-sm" width="88px" />

          <AkSkeleton className="block h-7.5 rounded-sm" width="72px" />
        </div>
      </div>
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
    <div className={BODY_FRAME} data-test-report-loading>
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
    </div>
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
        crumb={<AkSkeleton className={_bar} width="160px" height="19px" />}
        parent={parent}
        title={<AkSkeleton className={_bar} width="320px" height="31px" />}
        query={<AkSkeleton className={_bar} width="420px" height="19px" />}
        saveState={undefined}
        meta={<AkSkeleton className={_bar} width="240px" height="20px" />}
        actions={
          <>
            <AkSkeleton className="block h-9 rounded-sm" width="135px" />

            <AkSkeleton className="block h-9 rounded-sm" width="169px" />

            <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-neutral-300" />

            <AkSkeleton className="block size-9 rounded-sm" width="36px" />
          </>
        }
      />

      <ReportBodySkeleton />
    </div>
  );
}
