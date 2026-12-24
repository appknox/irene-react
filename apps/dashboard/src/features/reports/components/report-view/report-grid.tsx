import type { ComponentProps } from 'react';

import { AkTable } from '@irene/ui/ak-table';
import { cn } from '@irene/ui/cn';
import type { AkTableRowData } from '@irene/ui/ak-table/helpers';

type ReportGridProps<TData extends AkTableRowData> = ComponentProps<typeof AkTable<TData>> & {
  isWide: boolean;
};

/**
 * The design system's table drawn as a report's grid: every cell boxed, a grey
 * header in semibold whose cells carry their own padding (a sort button fills
 * each one), and rows that read from the top of the cell. Shared by the table
 * and its loading skeleton so the two cannot drift.
 *
 * A narrow report lays its columns out evenly; a wide one lets them take their
 * content's width and scrolls sideways.
 *
 * @param props.isWide - Whether the report has more columns than fit.
 * @param props.className - Classes for the table.
 */
export function ReportGrid<TData extends AkTableRowData>({
  isWide,
  className,
  ...props
}: Readonly<ReportGridProps<TData>>) {
  return (
    <AkTable
      variant="full-bordered"
      className={cn(
        'text-base leading-4.75 text-foreground',
        '[&_td]:align-top [&_th]:font-semibold [&_thead_th]:p-0',
        !isWide && 'table-fixed',
        className
      )}
      {...props}
    />
  );
}
