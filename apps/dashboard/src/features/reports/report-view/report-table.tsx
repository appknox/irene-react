import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import type { ApiReportRow } from '@irene/api/services/saved-report';

import { formatCellValue } from '@/features/reports/utils';

import { ReportMessage } from './report-message';
import { ReportPagination } from './report-pagination';
import { TableSkeletonRows } from './report-skeleton';
import { sortRows, type ReportSort } from './table-sort';
import { BODY_CELL, HEAD_CELL } from './table-styles';
import type { ViewColumn } from './state';

/** Past this many columns the table scrolls sideways and keeps its first column in view. */
const WIDE_TABLE_COLUMNS = 6;

/** Once the table scrolls sideways, columns take their content's width between 200px and 360px. */
const WIDE_CELL = 'max-w-90 min-w-50';

const DATE_TYPES = new Set(['datetime', 'date']);

/**
 * A cell's text: dates with the month named, everything else as it is.
 * Unlike irene, `false` and `0` show rather than reading as blank.
 */
const _cellText = (value: unknown, type: string) =>
  DATE_TYPES.has(type) && value
    ? formatDateTime(String(value), 'mediumDate')
    : formatCellValue(value);

/**
 * A cell's value, cut at six lines with "more details" when it runs longer, so one long finding
 * does not make its row tall; the toggle shows it in full and cuts it again.
 */
function CellText({ text }: Readonly<{ text: string }>) {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [cut, setCut] = useState(false);

  /* Measured while cut, so the toggle shows only for a value that does not fit. */
  useLayoutEffect(() => {
    const element = ref.current;

    if (element && !expanded) {
      setCut(element.scrollHeight > element.clientHeight + 1);
    }
  }, [text, expanded]);

  return (
    <>
      <div
        ref={ref}
        className={cn('whitespace-pre-wrap wrap-break-word', !expanded && 'line-clamp-6')}
      >
        {text}
      </div>

      {(cut || expanded) && (
        <AkButton
          variant="text"
          color="primary"
          noPadding
          className="mt-1 h-fit"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? akMT('lessDetails') : akMT('moreDetails')}
        </AkButton>
      )}
    </>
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
    isWide && index === 0
      ? `sticky left-0 z-1 ${background} shadow-[inset_-1px_0_0_var(--color-border)]`
      : '';

  /* With no rows the message stands in for the table, so a wide report's columns do not make it scroll sideways. */
  const isEmpty = !isLoading && rows.length === 0;

  return (
    <div className="flex flex-col" data-test-report-table>
      {isEmpty ? (
        <div className="border-t border-border" data-test-report-empty>
          <ReportMessage
            kind={isFiltered ? 'noResults' : 'empty'}
            size="inline"
            title={akMT('noResultsFound')}
            body={akMT('reportModule.noResultDesc')}
          >
            {isFiltered && (
              <button
                type="button"
                className="
                  rounded-sm border border-border-strong bg-background px-3 py-1.5 text-base
                  text-neutral-700
                  hover:bg-neutral-100
                "
                onClick={props.onClearFilters}
                data-test-report-clear-filters
              >
                {akMT('reportModule.view.clearFilters')}
              </button>
            )}
          </ReportMessage>
        </div>
      ) : (
        <div className={cn(isWide && 'overflow-x-auto')}>
          <table
            className={cn('w-full border-collapse', !isWide && 'table-fixed')}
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
                      aria-sort={
                        direction === 'asc'
                          ? 'ascending'
                          : direction === 'desc'
                            ? 'descending'
                            : 'none'
                      }
                      className={cn(HEAD_CELL, pinned(index, 'bg-neutral-100'))}
                    >
                      <button
                        type="button"
                        title={akMT('reportModule.view.sortBy', { column: column.label })}
                        className={cn(
                          `
                            group flex w-full items-center justify-between gap-2 px-4.25 py-2.5
                            text-left
                            hover:bg-neutral-200/70
                            focus-visible:ring-2 focus-visible:ring-primary
                            focus-visible:outline-none focus-visible:ring-inset
                          `,
                          /* The label is cut, not wrapped, so it cannot widen its column past the cells' limit. */
                          isWide && 'max-w-90 min-w-50'
                        )}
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
              {isLoading && <TableSkeletonRows columns={columns} pinned={pinned} />}

              {!isLoading &&
                sortedRows.map((row, rowIndex) => (
                  <tr key={offset + rowIndex}>
                    {columns.map((column, index) => {
                      const text = _cellText(row[column.field], column.type);

                      return (
                        <td
                          key={column.field}
                          className={cn(BODY_CELL, 'align-top', pinned(index, 'bg-background'))}
                        >
                          <div className={cn(isWide && WIDE_CELL)}>
                            <CellText text={text} />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <ReportPagination
        count={count}
        limit={limit}
        offset={offset}
        shown={rows.length}
        onPage={props.onPage}
      />
    </div>
  );
}
