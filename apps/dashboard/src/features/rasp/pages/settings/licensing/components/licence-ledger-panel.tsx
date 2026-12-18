import { useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { RaspService, type ApiRaspLicenceRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSettingsKeys } from '@/features/rasp/queries/settings';

import { formatLedgerDay, licenceStateOf, licenceStateStatus } from '../utils';

const ledgerColumn = createAkTableColumns<ApiRaspLicenceRow>();

/**
 * A value of the ledger set in the monospace face, or a dash when blank.
 *
 * @param props.value - The value.
 */
function Mono({ value }: Readonly<{ value: string }>) {
  return value ? (
    <AkTypography tag="span" variant="body2" className="font-mono break-all">
      {value}
    </AkTypography>
  ) : (
    <AkTypography tag="span" variant="body2" color="textSecondary">
      {akMT('rasp.common.none')}
    </AkTypography>
  );
}

/**
 * The ledger's columns, with a revoke control on each row that can still be
 * revoked when the member may revoke.
 *
 * @param onRevoke - Called with the row to revoke; omitted when the member may not.
 * @returns The columns.
 */
const ledgerColumns = (onRevoke?: (row: ApiRaspLicenceRow) => void) => {
  const columns = [
    ledgerColumn.accessor('account', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.account'),
      meta: { width: onRevoke ? '13%' : '14%' },
      cell: ({ getValue }) => getValue() || akMT('rasp.common.none'),
    }),

    ledgerColumn.accessor('appId', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.app'),
      meta: { width: onRevoke ? '19%' : '21%' },
      cell: ({ getValue }) => <Mono value={getValue()} />,
    }),

    ledgerColumn.accessor('platform', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.platform'),
      meta: { width: '10%' },
      cell: ({ getValue }) => <RaspTag label={getValue()} />,
    }),

    ledgerColumn.accessor('bundle', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.bundle'),
      meta: { width: onRevoke ? '17%' : '19%' },
      cell: ({ getValue }) => <Mono value={getValue()} />,
    }),

    ledgerColumn.accessor('source', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.source'),
      meta: { width: '10%' },
      cell: ({ getValue }) => <RaspTag label={getValue()} />,
    }),

    ledgerColumn.accessor('epoch', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.epoch'),
      meta: { width: '7%', align: 'right' },
    }),

    ledgerColumn.display({
      id: 'state',
      header: () => akMT('rasp.settings.licensing.ledger.columns.state'),
      meta: { width: '10%' },
      cell: ({ row }) => {
        const state = licenceStateOf(row.original);

        return <RaspStatusChip status={licenceStateStatus(state)} label={state} />;
      },
    }),

    ledgerColumn.accessor('endsAt', {
      header: () => akMT('rasp.settings.licensing.ledger.columns.ends'),
      meta: { width: '9%' },
      cell: ({ getValue }) => formatLedgerDay(getValue()),
    }),
  ];

  if (!onRevoke) {
    return ledgerColumn.columns(columns);
  }

  return ledgerColumn.columns([
    ...columns,
    ledgerColumn.display({
      id: 'revoke',
      header: () => (
        <span className="sr-only">{akMT('rasp.settings.licensing.ledger.revoke')}</span>
      ),
      meta: { width: '5%', align: 'right' },
      cell: ({ row }) =>
        licenceStateOf(row.original) === 'revoked' ? (
          akMT('rasp.common.none')
        ) : (
          <AkButton
            variant="text"
            color="error"
            size="sm"
            aria-label={akMT('rasp.settings.licensing.ledger.revokeOf', {
              app: row.original.appId,
              platform: row.original.platform,
            })}
            onClick={() => onRevoke(row.original)}
            data-test-rasp-licence-revoke
          >
            {akMT('rasp.settings.licensing.ledger.revoke')}
          </AkButton>
        ),
    }),
  ]);
};

/** Props for `RaspLicenceLedgerPanel`. */
interface RaspLicenceLedgerPanelProps {
  licences: UseQueryResult<ApiRaspLicenceRow[]>;
  canIssue: boolean;
  canRevoke: boolean;
}

/**
 * The entitlement ledger, read again every 15 seconds. A member with
 * `licence:revoke` may revoke a row that is not revoked yet, after a question
 * saying the verdict then denies until someone reconciles it in writing.
 *
 * @param props.licences - The ledger's query.
 * @param props.canIssue - Whether the member may grant, which the empty state's hint names.
 * @param props.canRevoke - Whether the member may revoke.
 */
export function RaspLicenceLedgerPanel({
  licences,
  canIssue,
  canRevoke,
}: Readonly<RaspLicenceLedgerPanelProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [revoking, setRevoking] = useState<ApiRaspLicenceRow | null>(null);

  const revoke = useMutation({
    mutationFn: (id: string) => RaspService.revokeLicence(organizationId, id),
    onSettled: () => setRevoking(null),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: raspSettingsKeys.licences(organizationId) }),
  });

  const columns = useMemo(() => ledgerColumns(canRevoke ? setRevoking : undefined), [canRevoke]);

  return (
    <RaspPanel
      title={akMT('rasp.settings.licensing.ledger.title')}
      note={akMT('rasp.settings.licensing.ledger.note')}
    >
      {licences.isPending && <RaspLoadingState />}

      {licences.isError && (
        <RaspErrorState error={licences.error} onRetry={() => void licences.refetch()} />
      )}

      {licences.isSuccess && (
        <AkTable
          columns={columns}
          data={licences.data}
          caption={akMT('rasp.settings.licensing.ledger.title')}
          getRowId={(row) => row.id}
          emptyState={
            <RaspEmptyState
              title={akMT('rasp.settings.licensing.ledger.emptyTitle')}
              hint={
                canIssue
                  ? akMT('rasp.settings.licensing.ledger.emptyHintIssuer')
                  : akMT('rasp.settings.licensing.ledger.emptyHint')
              }
            />
          }
        />
      )}

      {revoke.isError && <RaspErrorState error={revoke.error} />}

      <AkConfirmBox
        isOpen={Boolean(revoking)}
        title={akMT('rasp.settings.licensing.ledger.revoke')}
        description={
          revoking
            ? akMT('rasp.settings.licensing.ledger.revokeQuestion', {
                app: revoking.appId,
                platform: revoking.platform,
              })
            : ''
        }
        confirmText={akMT('rasp.settings.licensing.ledger.revoke')}
        isWorking={revoke.isPending}
        onConfirm={() => revoking && revoke.mutate(revoking.id)}
        onCancel={() => setRevoking(null)}
      />
    </RaspPanel>
  );
}
