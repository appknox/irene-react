import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspLicenceKeyStatus } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspLicenceKeysOptions } from '@/features/rasp/queries/settings';

import { formatLedgerDay } from '../utils';

type LicenceKey = ApiRaspLicenceKeyStatus['theKeys'][number];

const keyColumn = createAkTableColumns<LicenceKey>();

const KEY_COLUMNS = keyColumn.columns([
  keyColumn.accessor('keyId', {
    header: () => akMT('rasp.settings.licensing.keys.columns.key'),
    meta: { width: '36%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono">
        {getValue()}
      </AkTypography>
    ),
  }),

  keyColumn.accessor('custody', {
    header: () => akMT('rasp.settings.licensing.keys.columns.custody'),
    meta: { width: '40%' },
    cell: ({ getValue }) => (
      <RaspStatusChip status={getValue().startsWith('L1') ? 'ok' : 'warned'} label={getValue()} />
    ),
  }),

  keyColumn.accessor('created', {
    header: () => akMT('rasp.settings.licensing.keys.columns.created'),
    meta: { width: '24%' },
    cell: ({ getValue }) => formatLedgerDay(getValue()),
  }),
]);

/**
 * The licence signing keys and the custody each is held in; L1, a hardware
 * module, is the strongest. The custody ladder the server names sits beside
 * the title.
 */
export function RaspLicenceKeysPanel() {
  const organizationId = useRaspOrganizationId();
  const keys = useQuery(raspLicenceKeysOptions(organizationId));

  return (
    <RaspPanel title={akMT('rasp.settings.licensing.keys.title')} note={keys.data?.theLadder}>
      {keys.isPending && <RaspLoadingState rows={2} />}

      {keys.isError && <RaspErrorState error={keys.error} onRetry={() => void keys.refetch()} />}

      {keys.isSuccess && (
        <AkTable
          columns={KEY_COLUMNS}
          data={keys.data.theKeys}
          caption={akMT('rasp.settings.licensing.keys.caption')}
          getRowId={(key) => key.keyId}
          emptyState={
            <RaspEmptyState
              title={akMT('rasp.settings.licensing.keys.emptyTitle')}
              hint={akMT('rasp.settings.licensing.keys.sealed')}
            />
          }
        />
      )}

      {keys.isSuccess && keys.data.theKeys.length > 0 && (
        <AkTypography variant="body2" color="textSecondary" className="px-4 py-3">
          {akMT('rasp.settings.licensing.keys.sealed')}
        </AkTypography>
      )}
    </RaspPanel>
  );
}
