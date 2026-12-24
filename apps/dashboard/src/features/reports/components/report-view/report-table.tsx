import { createContext, use, useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { cn } from '@irene/ui/cn';
import type { ApiReportRow } from '@irene/api/services/saved-report';

import {
  SORT_STATE,
  sortRows,
  type ReportSort,
} from '@/features/reports/utils/report-view/table-sort';

import type { ViewColumn } from '@/features/reports/utils/report-view/state';

import { CellText, SortHeader } from './report-cells';
import { ReportGrid } from './report-grid';
import { ReportMessage } from './report-message';
import { ReportPagination } from './report-pagination';
import { CellSkeleton } from './report-skeleton';

/** Past this many columns the table scrolls sideways and keeps its first column in view. */
const WIDE_TABLE_COLUMNS = 6;

/** How many placeholder rows stand in for a page while it is read. */
const LOADING_ROWS = 10;

/** One row of the grid: a row of the page, or a placeholder while the page is read. */
interface GridRow {
  id: string;
  values: ApiReportRow | null;
}

const _gridColumn = createAkTableColumns<GridRow>();

/** What the grid's header and cells read beyond their own row and column. */
interface GridState {
  byField: Map<string, { column: ViewColumn; index: number }>;
  sort: ReportSort | null;
  isWide: boolean;
  onSort: (field: string) => void;
}

const _GridContext = createContext<GridState>({
  byField: new Map(),
  sort: null,
  isWide: false,
  onSort: () => undefined,
});

/*
  The header and cell renderers are components declared once, reading the sort and the columns
  from context: the table renders a renderer as a component, so one rebuilt with the columns would
  be a new component each time and remount its cells (losing a cell's More details) and headers.
*/

/** A column's header, as the grid renders it: the sort button for the column it belongs to. */
function GridHeader({ column }: Readonly<{ column: { id: string } }>) {
  const { byField, sort, isWide, onSort } = use(_GridContext);
  const entry = byField.get(column.id);

  if (!entry) {
    return null;
  }

  return (
    <SortHeader
      column={entry.column}
      direction={sort?.field === column.id ? sort.direction : null}
      isWide={isWide}
      onSort={onSort}
    />
  );
}

interface GridCellProps {
  row: { original: GridRow; index: number };
  column: { id: string };
}

/** A cell, as the grid renders it: the row's value, or a skeleton bar for a placeholder row. */
function GridCell({ row, column }: Readonly<GridCellProps>) {
  const { byField, isWide } = use(_GridContext);
  const entry = byField.get(column.id);

  if (!entry) {
    return null;
  }

  if (!row.original.values) {
    return <CellSkeleton row={row.index} column={entry.index} />;
  }

  return (
    <div className={cn(isWide && 'max-w-90 min-w-50')}>
      <CellText value={row.original.values[column.id]} type={entry.column.type} />
    </div>
  );
}

/**
 * The grid's columns: a sorting header each, and the row's value or a skeleton bar. Once the
 * table scrolls sideways its first column stays in view with a line on its right, drawn by the
 * cell itself since a collapsed border does not travel with a sticky cell.
 *
 * @param columns - The shown columns.
 * @param sort - The column the rows are sorted by, announced on its header.
 * @param isWide - Whether the table scrolls sideways.
 * @returns The column definitions.
 */
const _gridColumns = (columns: ViewColumn[], sort: ReportSort | null, isWide: boolean) =>
  columns.map((column, index) => {
    const direction = sort?.field === column.field ? sort.direction : null;
    const isPinned = isWide && index === 0;

    return _gridColumn.display({
      id: column.field,
      header: GridHeader,
      cell: GridCell,
      meta: {
        sort: SORT_STATE[direction ?? 'none'].ariaSort,
        headerClassName: cn(
          isPinned &&
            `
              sticky left-0 z-1
              after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-border
            `
        ),
        cellClassName: cn(
          isPinned &&
            `
              sticky left-0 z-1 bg-background
              after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-border
            `
        ),
      },
    });
  });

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
  const { onSort } = props;

  const gridColumns = useMemo(() => _gridColumns(columns, sort, isWide), [columns, sort, isWide]);

  const gridState = useMemo<GridState>(
    () => ({
      byField: new Map(columns.map((column, index) => [column.field, { column, index }])),
      sort,
      isWide,
      onSort,
    }),
    [columns, sort, isWide, onSort]
  );

  const gridRows = useMemo<GridRow[]>(
    () =>
      isLoading
        ? Array.from({ length: LOADING_ROWS }, (_, index) => ({
            id: `loading-${index}`,
            values: null,
          }))
        : /* Each row keeps the id of its place on the page, so a sort moves rows rather than refilling them. */
          sortedRows.map((values) => ({ id: String(offset + rows.indexOf(values)), values })),
    [isLoading, sortedRows, rows, offset]
  );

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
              <AkButton
                variant="outlined"
                color="neutral"
                size="sm"
                className="h-auto px-3 py-1.5 text-base font-normal text-neutral-700"
                onClick={props.onClearFilters}
                data-test-report-clear-filters
              >
                {akMT('reportModule.view.clearFilters')}
              </AkButton>
            )}
          </ReportMessage>
        </div>
      ) : (
        <_GridContext value={gridState}>
          <ReportGrid
            isWide={isWide}
            columns={gridColumns}
            data={gridRows}
            caption={title}
            getRowId={(row) => row.id}
            aria-busy={isLoading || undefined}
          />
        </_GridContext>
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
