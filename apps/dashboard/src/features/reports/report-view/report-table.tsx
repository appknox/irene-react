import { useMemo, useState } from 'react';

import type { ApiReportRow } from '@irene/api/services/saved-report';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import { formatCellValue } from '@/features/reports/utils';

import { ReportPagination } from './report-pagination';
import type { ViewColumn } from './state';
import { sortRows, type ReportSort } from './table-sort';

/** How much of a long value shows before "more details", as irene cuts it. */
const LONG_VALUE = 1000;

/** Past this many columns the table scrolls sideways and keeps its first column in view. */
const WIDE_TABLE_COLUMNS = 6;

/** How wide each column is at least once the table scrolls sideways. */
const WIDE_COLUMN_PX = 170;

const DATE_TYPES = new Set(['datetime', 'date']);

const HEAD_CELL = 'border border-border bg-neutral-100 p-0 text-left text-base leading-4.75 font-semibold text-foreground';
const BODY_CELL = 'border border-neutral-100 px-4.25 py-3.5 text-base leading-4.75 text-foreground';

/**
 * A cell's text: dates with the month named, everything else as it is.
 * Unlike irene, `false` and `0` show rather than reading as blank.
 */
const _cellText = (value: unknown, type: string) =>
  DATE_TYPES.has(type) && value ? formatDateTime(String(value), 'mediumDate') : formatCellValue(value);

/** A value longer than irene shows in full, cut short with a toggle. */
function LongValue({ text }: Readonly<{ text: string }>) {
  const [expanded, setExpanded] = useState(false);

  return (
    <span className="whitespace-pre-wrap">
      {expanded ? text : `${text.slice(0, LONG_VALUE)}…`}{' '}

      <AkButton variant="text" color="primary" noPadding className="h-fit" onClick={() => setExpanded(!expanded)}>
        {expanded ? akMT('lessDetails') : akMT('moreDetails')}
      </AkButton>
    </span>
  );
}

interface ReportTableProps {
  title: string;
  columns: ViewColumn[];
  rows: ApiReportRow[];
  count: number;
  limit: number;
  offset: number;
  isLoading: boolean;
  isFiltered: boolean;
  sort: ReportSort | null;
  onSort: (field: string) => void;
  onClearFilters: () => void;
  onPage: (page: { limit: number; offset: number }) => void;
}

/**
 * One page of a report's rows in the view's shown columns, as the design draws
 * it: a grey header whose cells sort the rows (ascending, descending, off), a
 * first column that stays in view once the table scrolls sideways, and the
 * page size, range and previous and next below.
 *
 * @param props.title - The report's title, used as the table's caption.
 * @param props.columns - The view's columns; only the shown ones are drawn.
 * @param props.rows - The rows of this page.
 * @param props.count - How many rows match.
 * @param props.limit - The page size.
 * @param props.offset - The first row of this page.
 * @param props.isLoading - Whether the page is being read.
 * @param props.isFiltered - Whether filters are applied, for the empty message.
 * @param props.sort - The column the rows are sorted by.
 * @param props.onSort - Sorts by a column, in turn ascending, descending and off.
 * @param props.onClearFilters - Removes every filter.
 * @param props.onPage - Moves to another page or page size.
 */
export function ReportTable(props: Readonly<ReportTableProps>) {
  const { title, rows, count, limit, offset, isLoading, isFiltered, sort } = props;
  const columns = useMemo(() => props.columns.filter((column) => column.selected), [props.columns]);
  const sortedRows = useMemo(() => sortRows(rows, sort, columns), [rows, sort, columns]);
  const isWide = columns.length > WIDE_TABLE_COLUMNS;

  /* Once the table scrolls sideways, its first column stays in view with a line on its right. */
  const pinned = (index: number, background: string) =>
    isWide && index === 0 ? `sticky left-0 z-1 ${background} shadow-[inset_-1px_0_0_var(--color-border)]` : '';

  return (
    <div className="flex flex-col" data-test-report-table>
      <div className={cn(isWide && 'overflow-x-auto')}>
        <table
          className="w-full table-fixed border-collapse"
          style={isWide ? { minWidth: columns.length * WIDE_COLUMN_PX } : undefined}
          aria-busy={isLoading || undefined}
        >
          <caption className="sr-only">{title}</caption>

          <thead>
            <tr>
              {columns.map((column, index) => {
                const direction = sort?.field === column.field ? sort.direction : null;

                return (
                  <th
                    key={column.field}
                    scope="col"
                    aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}
                    className={cn(HEAD_CELL, pinned(index, 'bg-neutral-100'))}
                  >
                    <button
                      type="button"
                      title={akMT('reportModule.view.sortBy', { column: column.label })}
                      className="
                        group flex w-full items-center justify-between gap-2 px-4.25 py-2.5
                        text-left
                        hover:bg-neutral-200/70
                        focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                        focus-visible:ring-inset
                      "
                      onClick={() => props.onSort(column.field)}
                      data-test-report-sort={column.field}
                    >
                      <span className="truncate">{column.label}</span>

                      <AkIcon
                        name={
                          direction === 'asc'
                            ? 'lucide:arrow-up'
                            : direction === 'desc'
                              ? 'lucide:arrow-down'
                              : 'lucide:chevrons-up-down'
                        }
                        className={cn(
                          'size-3.5 shrink-0',
                          direction
                            ? 'text-foreground'
                            : `
                              text-neutral-500 opacity-0 transition-opacity
                              group-hover:opacity-100
                              group-focus-visible:opacity-100
                            `
                        )}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {isLoading &&
              Array.from({ length: 6 }, (_, row) => (
                <tr key={`loading-${row}`} aria-hidden="true">
                  {columns.map((column, index) => (
                    <td key={column.field} className={cn(BODY_CELL, pinned(index, 'bg-background'))}>
                      <div
                        className="
                          h-3 animate-pulse rounded-xs bg-neutral-200
                          motion-reduce:animate-none
                        "
                        style={{ width: `${55 + ((row * 17 + index * 29) % 40)}%` }}
                      />
                    </td>
                  ))}
                </tr>
              ))}

            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className={cn(BODY_CELL, 'py-8.5 text-center')} data-test-report-empty>
                  <p className="m-0 font-semibold">
                    {isFiltered
                      ? akMT('reportModule.view.noMatchTitle')
                      : akMT('reportModule.savedReports.noRowsTitle')}
                  </p>

                  <p className="m-0 mt-1 text-foreground-muted">
                    {isFiltered
                      ? akMT('reportModule.view.noMatchBody')
                      : akMT('reportModule.savedReports.noRowsBody')}
                  </p>

                  {isFiltered && (
                    <button
                      type="button"
                      className="
                        mt-2.5 rounded-sm border border-border-strong bg-background px-3 py-1.5
                        text-base text-neutral-700
                        hover:bg-neutral-100
                      "
                      onClick={props.onClearFilters}
                      data-test-report-clear-filters
                    >
                      {akMT('reportModule.view.clearFilters')}
                    </button>
                  )}
                </td>
              </tr>
            )}

            {!isLoading &&
              sortedRows.map((row, rowIndex) => (
                <tr key={offset + rowIndex}>
                  {columns.map((column, index) => {
                    const text = _cellText(row[column.field], column.type);

                    return (
                      <td
                        key={column.field}
                        title={isWide ? text : undefined}
                        className={cn(BODY_CELL, isWide && 'truncate', pinned(index, 'bg-background'))}
                      >
                        {text.length > LONG_VALUE ? <LongValue text={text} /> : text}
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <ReportPagination count={count} limit={limit} offset={offset} shown={rows.length} onPage={props.onPage} />
    </div>
  );
}
