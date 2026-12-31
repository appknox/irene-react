import { useMemo } from 'react';

import { AkTable } from '@irene/ui/ak-table';
import type { AkTableColumn, AkTableRowData } from '@irene/ui/ak-table/helpers';

/** Props for the `TableSkeleton` component. */
interface TableSkeletonProps<TData extends AkTableRowData> {
  /** The table's own columns, which the placeholders are laid out to match. */
  columns: Array<AkTableColumn<TData>>;
  rows?: number;
  dense?: boolean;
  caption: string;
  className?: string;
  wrapperClassName?: string;
}

/**
 * Stands in for a table whose rows have not arrived.
 *
 * It is the table itself with placeholder cells, built from the table's own
 * columns: the headings are real, and each placeholder has the width, the
 * alignment and the shape its column gives it, so nothing moves when the rows
 * arrive.
 *
 * @param props.columns - The columns of the table being waited on. A column's `meta.placeholder` draws its cells; a plain bar unless set.
 * @param props.rows - How many placeholder rows to draw.
 * @param props.dense - Tightens the cells, matching a dense table.
 * @param props.caption - Says what is loading, for a screen reader.
 * @param props.className - Classes for the table, matching the one being waited on.
 * @param props.wrapperClassName - Classes for the element that scrolls.
 */
function TableSkeleton<TData extends AkTableRowData>({
  columns,
  rows = 5,
  ...props
}: Readonly<TableSkeletonProps<TData>>) {
  const noRows = useMemo<TData[]>(() => [], []);

  return (
    <AkTable
      columns={columns}
      data={noRows}
      placeholderRows={rows}
      aria-busy
      data-test-table-skeleton
      {...props}
    />
  );
}

export { TableSkeleton };
