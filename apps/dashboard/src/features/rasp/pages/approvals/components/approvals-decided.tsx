import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';

import { raspApprovalActionName, raspApprovalSummary, shortenRaspIdent } from '../utils';

/**
 * A principal's identifier, shortened, with the whole of it on its title.
 *
 * @param props.ident - The identifier.
 */
function Ident({ ident }: Readonly<{ ident: string }>) {
  return (
    <AkTypography
      tag="span"
      variant="body2"
      color="textSecondary"
      className="font-mono"
      title={ident}
    >
      {shortenRaspIdent(ident)}
    </AkTypography>
  );
}

const decidedColumn = createAkTableColumns<ApiRaspApprovalRow>();

const DECIDED_COLUMNS = decidedColumn.columns([
  decidedColumn.accessor('decidedAt', {
    header: () => akMT('rasp.approvals.columns.when'),
    meta: { width: '16%' },
    cell: ({ row }) => <RaspTimestamp iso={row.original.decidedAt ?? row.original.requestedAt} />,
  }),

  decidedColumn.accessor('action', {
    header: () => akMT('rasp.approvals.columns.action'),
    meta: { width: '14%' },
    cell: ({ getValue }) => <RaspTag label={raspApprovalActionName(getValue())} />,
  }),

  decidedColumn.accessor('payload', {
    header: () => akMT('rasp.approvals.columns.summary'),
    meta: { width: '30%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono break-all">
        {raspApprovalSummary(getValue())}
      </AkTypography>
    ),
  }),

  decidedColumn.accessor('requestedBy', {
    header: () => akMT('rasp.approvals.columns.requestedBy'),
    meta: { width: '14%' },
    cell: ({ getValue }) => <Ident ident={getValue()} />,
  }),

  decidedColumn.accessor('decidedBy', {
    header: () => akMT('rasp.approvals.columns.decidedBy'),
    meta: { width: '14%' },
    cell: ({ getValue }) => <Ident ident={getValue()} />,
  }),

  decidedColumn.accessor('state', {
    header: () => akMT('rasp.approvals.columns.outcome'),
    meta: { width: '12%' },
    cell: ({ getValue }) => (
      <RaspStatusChip status={getValue() === 'approved' ? 'ok' : 'blocked'} label={getValue()} />
    ),
  }),
]);

/**
 * The decided requests, newest as rasp-api orders them: who asked, who
 * decided, and how.
 *
 * @param props.decided - The decided approvals.
 */
export function RaspApprovalsDecided({ decided }: Readonly<{ decided: ApiRaspApprovalRow[] }>) {
  return (
    <AkTable
      columns={DECIDED_COLUMNS}
      data={decided}
      caption={akMT('rasp.approvals.decided.caption')}
      getRowId={(row) => row.id}
      emptyState={<RaspEmptyState title={akMT('rasp.approvals.decided.emptyTitle')} />}
    />
  );
}
