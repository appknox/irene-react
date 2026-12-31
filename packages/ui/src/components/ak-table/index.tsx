import { useTable, type RowData } from '@tanstack/react-table';
import { type VariantProps } from 'class-variance-authority';
import { type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

import { AK_TABLE_FEATURES, type AkTableColumn } from './helpers';
import { akTableVariants } from './variants';

type AkTableProps<TData extends RowData> = Omit<ComponentProps<'table'>, 'children'> &
  VariantProps<typeof akTableVariants> & {
    columns: Array<AkTableColumn<TData>>;
    data: TData[];
    caption?: ReactNode;
    emptyState?: ReactNode;
    placeholderRows?: number;
    getRowId?: (row: TData, index: number) => string;
    wrapperClassName?: string;
    onRowClick?: (
      row: TData,
      event: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>
    ) => void;
  };

/**
 * The design system's table, over TanStack Table's headless model.
 *
 * Columns carry their own header and cell rendering, so a caller describes the
 * table rather than writing its markup. The styling is variant-driven and the
 * element stays a real `<table>`, so a screen reader reads it as one.
 *
 * @param props.columns - What to show, one entry per column.
 * @param props.data - The rows, stable between renders so the model is not rebuilt.
 * @param props.variant - Which rules are drawn.
 * @param props.headerColor - Whether the header carries a fill.
 * @param props.borderColor - How strongly the rules are drawn.
 * @param props.hoverable - Tints a row under the pointer.
 * @param props.dense - Tightens the cells.
 * @param props.caption - Names the table for a screen reader, and on screen unless hidden.
 * @param props.emptyState - Shown in place of the body when there are no rows.
 * @param props.placeholderRows - How many placeholder rows to draw in place of the body while the
 * rows are read, each cell as its column's `meta.placeholder` draws it.
 * @param props.getRowId - Identifies a row, so React keeps its element across a reorder.
 * @param props.wrapperClassName - Classes for the element that scrolls.
 * @param props.onRowClick - Called with the row behind the one acted on, which also makes the
 * rows reachable by keyboard. A control inside a row is acted on first, so a caller that has one
 * checks what the event came from.
 */
function AkTable<TData extends RowData>({
  columns,
  data,
  variant,
  headerColor,
  borderColor,
  hoverable,
  dense,
  caption,
  emptyState,
  placeholderRows = 0,
  getRowId,
  className,
  wrapperClassName,
  onRowClick,
  ...props
}: AkTableProps<TData>) {
  const table = useTable({ features: AK_TABLE_FEATURES, columns, data, getRowId });
  const rows = table.getRowModel().rows;
  const leafColumns = table.getAllLeafColumns();
  const isAwaitingRows = placeholderRows > 0;

  /* A table that sets any width lays out fixed, so every width is honoured exactly. */
  const hasColumnWidths = leafColumns.some((column) => column.columnDef.meta?.width);

  /*
    Positioned so the caption below stays inside it. `sr-only` positions the
    caption absolutely, and an absolutely positioned element whose ancestors
    are all static is laid out against the document rather than against the
    element that scrolls it — which leaves it hanging below the fold and makes
    the document as tall as the table, scrollbar and all.
  */
  return (
    <div className={cn('relative w-full overflow-x-auto', wrapperClassName)}>
      <table
        data-slot="table"
        data-variant={variant ?? 'semi-bordered'}
        className={cn(
          akTableVariants({ variant, headerColor, borderColor, hoverable, dense }),
          hasColumnWidths && 'table-fixed',
          className
        )}
        {...props}
      >
        {caption && <caption className="sr-only">{caption}</caption>}

        {hasColumnWidths && (
          <colgroup>
            {leafColumns.map((column) => (
              <col key={column.id} style={{ width: column.columnDef.meta?.width }} />
            ))}
          </colgroup>
        )}

        <thead data-slot="table-head">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className={cn(
                    header.column.columnDef.meta?.align === 'center' && 'text-center',
                    header.column.columnDef.meta?.align === 'right' && 'text-right'
                  )}
                >
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody data-slot="table-body">
          {Array.from({ length: placeholderRows }, (_, index) => (
            <tr key={`placeholder-${index}`} data-slot="table-placeholder-row">
              {leafColumns.map(({ id, columnDef: { meta } }) => (
                <td
                  key={id}
                  className={cn(
                    meta?.align === 'center' && 'text-center',
                    meta?.align === 'right' && 'text-right'
                  )}
                >
                  {meta?.placeholder ? meta.placeholder(index) : <AkSkeleton width="80%" />}
                </td>
              ))}
            </tr>
          ))}

          {!isAwaitingRows &&
            rows.map((row) => (
              <tr
                key={row.id}
                data-slot="table-row"
                className={cn(onRowClick && 'cursor-pointer')}
                tabIndex={onRowClick && 0}
                onClick={onRowClick && ((event) => onRowClick(row.original, event))}
                /* Enter and Space act on the focused row, as they do on a control. */
                onKeyDown={
                  onRowClick &&
                  ((event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onRowClick(row.original, event);
                    }
                  })
                }
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      cell.column.columnDef.meta?.align === 'center' && 'text-center',
                      cell.column.columnDef.meta?.align === 'right' && 'text-right'
                    )}
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}

          {!isAwaitingRows && rows.length === 0 && emptyState && (
            <tr data-slot="table-empty">
              <td colSpan={columns.length} className="text-center">
                {emptyState}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export { AkTable };
