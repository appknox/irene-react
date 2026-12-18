import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspQuarantineRow } from '@irene/api/services/rasp';

import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { countRaspHeldReports, describeRaspRefusal } from '@/features/rasp/pages/quarantine/utils';
import { shortenRaspDigest } from '@/features/rasp/utils/format';

const refusalColumn = createAkTableColumns<ApiRaspQuarantineRow>();

const REFUSAL_COLUMNS = refusalColumn.columns([
  refusalColumn.accessor('installId', {
    header: () => akMT('rasp.installs.quarantine.columns.install'),
    meta: { width: '20%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono break-all" title={getValue()}>
        {shortenRaspDigest(getValue())}
      </AkTypography>
    ),
  }),

  refusalColumn.accessor('reasonCode', {
    header: () => akMT('rasp.installs.quarantine.columns.reason'),
    meta: { width: '18%' },
    cell: ({ getValue }) => <RaspStatusChip status="blocked" label={getValue()} />,
  }),

  refusalColumn.accessor('payload', {
    header: () => akMT('rasp.installs.quarantine.columns.tried'),
    meta: { width: '42%' },
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        <AkTypography tag="span" variant="body2" color="textSecondary">
          {describeRaspRefusal(row.original.reasonCode)}
        </AkTypography>

        <AkTypography
          tag="span"
          variant="body2"
          color="textSecondary"
          className="font-mono"
          data-test-rasp-quarantine-held
        >
          {akMT('rasp.installs.quarantine.reportsCount', {
            count: countRaspHeldReports(row.original.payload),
          })}
        </AkTypography>
      </div>
    ),
  }),

  refusalColumn.accessor('receivedAt', {
    header: () => akMT('rasp.installs.quarantine.columns.refusedAt'),
    meta: { width: '20%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} />,
  }),
]);

/**
 * The refused installs, newest first: what each presented, why it was refused
 * and how many of its reports are held apart from the trusted stream.
 *
 * @param props.rows - The refusals.
 */
export function RaspQuarantineTable({ rows }: Readonly<{ rows: ApiRaspQuarantineRow[] }>) {
  return (
    <AkTable
      columns={REFUSAL_COLUMNS}
      data={rows}
      caption={akMT('rasp.installs.quarantine.tableCaption')}
      getRowId={(row, index) => `${row.installId}:${index}`}
    />
  );
}
