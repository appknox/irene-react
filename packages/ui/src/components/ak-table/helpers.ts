import {
  createColumnHelper,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table';

/**
 * What a column may say about itself beyond its header and cells.
 *
 * @interface AkTableColumnMeta
 * @property {string} [width] - A CSS width for the column, e.g. `40%`. A table with any width set lays its columns out fixed, so the widths are honoured rather than treated as hints.
 * @property {'left' | 'center' | 'right'} [align] - How the column's header and cells are aligned. Left unless set.
 * @property {'ascending' | 'descending' | 'none'} [sort] - How the rows are sorted by this column, announced on its header as `aria-sort`. Left off for a column that does not sort.
 * @property {string} [headerClassName] - Classes added to the column's header cell, such as keeping it in view with `sticky`. The variant styles the cells from the table, which outranks a class on the cell, so these add to the padding, border and fill rather than replace them.
 * @property {string} [cellClassName] - Classes added to each of the column's body cells, on the same terms.
 */
export interface AkTableColumnMeta {
  width?: string;
  align?: 'left' | 'center' | 'right';
  sort?: 'ascending' | 'descending' | 'none';
  headerClassName?: string;
  cellClassName?: string;
}

/**
 * The core row model only, plus the column meta the design system reads. A
 * table that sorts, filters or paginates registers the feature it needs itself,
 * so no table pays for one it does not use.
 */
export const AK_TABLE_FEATURES = tableFeatures({ columnMeta: {} as AkTableColumnMeta });

/** What a row of an `AkTable` may be, so a component wrapping the table can be generic over it. */
export type AkTableRowData = RowData;

/** The feature set every `AkTable` column is written against. */
export type AkTableFeatures = typeof AK_TABLE_FEATURES;

/** One column of an `AkTable`, as the column helper builds it. */
export type AkTableColumn<TData extends RowData, TValue = unknown> = ColumnDef<
  AkTableFeatures,
  TData,
  TValue
>;

/**
 * Builds the column helper for one row shape, already bound to `AkTable`'s
 * feature set. Apps describe columns through this rather than depending on
 * TanStack Table themselves.
 *
 * @returns The helper, whose `accessor` and `display` build the columns.
 */
export const createAkTableColumns = <TData extends RowData>() =>
  createColumnHelper<AkTableFeatures, TData>();
