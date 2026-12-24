import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiReportRow, ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { formatCellValue } from '@/features/reports/utils/report-data';

const _column = createAkTableColumns<ApiReportRow>();

interface CardTableProps {
  title: string;
  columns: ApiSavedReportColumn[];
  rows: ApiReportRow[];
}

/**
 * The few rows a report card shows, in equal columns that cut long values
 * short, so the card keeps one height whatever the report holds.
 *
 * @param props.title - The report's title, which names the table.
 * @param props.columns - The columns shown.
 * @param props.rows - The rows shown.
 */
export function CardTable({ title, columns, rows }: Readonly<CardTableProps>) {
  const tableColumns = useMemo(
    () =>
      columns.map((column) =>
        _column.display({
          id: column.field,
          header: () => column.label,
          cell: ({ row }) => formatCellValue(row.original[column.field]),
          meta: { width: `${100 / columns.length}%` },
        })
      ),
    [columns]
  );

  return (
    <AkTable
      columns={tableColumns}
      data={rows}
      getRowId={(_row, index) => String(index)}
      variant="borderless"
      headerColor="transparent"
      aria-label={akMT('reportModule.chat.previewLabel', { title })}
      className="
        text-md
        [&_tbody_td]:h-8.5 [&_tbody_td]:truncate [&_tbody_td]:px-3 [&_tbody_td]:py-0
        [&_tbody_tr]:border-t [&_tbody_tr]:border-divider-subtle
        [&_thead_th]:h-8 [&_thead_th]:truncate [&_thead_th]:bg-background-subtle [&_thead_th]:px-3
        [&_thead_th]:py-0 [&_thead_th]:text-sm [&_thead_th]:font-semibold
        [&_thead_th]:text-foreground-muted
      "
      data-test-report-card-table
    />
  );
}
