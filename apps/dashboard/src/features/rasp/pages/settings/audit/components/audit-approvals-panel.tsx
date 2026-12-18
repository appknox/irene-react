import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspApprovalRow } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAuditApprovalsOptions } from '@/features/rasp/queries/settings';

import { approvalStatus } from '../utils';

const approvalColumn = createAkTableColumns<ApiRaspApprovalRow>();

const APPROVAL_COLUMNS = approvalColumn.columns([
  approvalColumn.accessor('action', {
    header: () => akMT('rasp.settings.audit.approvals.columns.change'),
    meta: { width: '28%' },
    cell: ({ row }) => (
      <div className="flex flex-col">
        <AkTypography tag="span" variant="body2" className="font-mono break-all">
          {row.original.action}
        </AkTypography>

        {typeof row.original.payload.appId === 'string' && (
          <AkTypography tag="span" variant="body2" color="textSecondary" className="break-all">
            {row.original.payload.appId}
          </AkTypography>
        )}
      </div>
    ),
  }),

  approvalColumn.accessor('requestedBy', {
    header: () => akMT('rasp.settings.audit.approvals.columns.requestedBy'),
    meta: { width: '22%' },
    cell: ({ row }) => (
      <div className="flex flex-col">
        <AkTypography tag="span" variant="body2" className="break-all">
          {row.original.requestedBy}
        </AkTypography>

        <RaspTimestamp iso={row.original.requestedAt} withRelative={false} />
      </div>
    ),
  }),

  approvalColumn.accessor('decidedBy', {
    header: () => akMT('rasp.settings.audit.approvals.columns.decidedBy'),
    meta: { width: '18%' },
    cell: ({ getValue }) =>
      getValue() || (
        <AkTypography tag="span" variant="body2" color="textSecondary">
          {akMT('rasp.settings.audit.approvals.notYet')}
        </AkTypography>
      ),
  }),

  approvalColumn.accessor('state', {
    header: () => akMT('rasp.settings.audit.approvals.columns.state'),
    meta: { width: '14%' },
    cell: ({ getValue }) => (
      <RaspStatusChip status={approvalStatus(getValue())} label={getValue()} />
    ),
  }),

  approvalColumn.accessor('decidedAt', {
    header: () => akMT('rasp.settings.audit.approvals.columns.decided'),
    meta: { width: '18%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
  }),
]);

/**
 * The four-eyes record: every approval, pending or decided, newest first, with
 * who requested it and who decided it. Read with `policy:write`, the scope the
 * approvals inbox needs; deciding stays in Approvals.
 */
export function RaspAuditApprovalsPanel() {
  const organizationId = useRaspOrganizationId();
  const approvals = useQuery(raspAuditApprovalsOptions(organizationId));

  const rows = useMemo(
    () =>
      [...(approvals.data?.pending ?? []), ...(approvals.data?.decided ?? [])].sort((a, b) =>
        b.requestedAt.localeCompare(a.requestedAt)
      ),
    [approvals.data]
  );

  return (
    <RaspPanel
      title={akMT('rasp.settings.audit.approvals.title')}
      note={akMT('rasp.settings.audit.approvals.note')}
    >
      {approvals.isPending && <RaspLoadingState rows={2} />}

      {approvals.isError && (
        <RaspErrorState error={approvals.error} onRetry={() => void approvals.refetch()} />
      )}

      {approvals.isSuccess && (
        <AkTable
          columns={APPROVAL_COLUMNS}
          data={rows}
          caption={akMT('rasp.settings.audit.approvals.caption')}
          getRowId={(row) => row.id}
          emptyState={<RaspEmptyState title={akMT('rasp.settings.audit.approvals.emptyTitle')} />}
        />
      )}

      <AkTypography variant="body2" color="textSecondary" className="px-4 py-3">
        {akMT('rasp.settings.audit.approvals.footnote')}
      </AkTypography>
    </RaspPanel>
  );
}
