import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspLicencesOptions } from '@/features/rasp/queries/settings';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { RaspLicenceGrantPanel } from './components/licence-grant-panel';
import { RaspLicenceKeysPanel } from './components/licence-keys-panel';
import { RaspLicenceLedgerPanel } from './components/licence-ledger-panel';
import { LICENCE_REFUSAL_REASONS, tallyLicences } from './utils';

type LicenceRefusal = (typeof LICENCE_REFUSAL_REASONS)[number];

const refusalColumn = createAkTableColumns<{ reason: LicenceRefusal }>();

const REFUSAL_COLUMNS = refusalColumn.columns([
  refusalColumn.accessor('reason', {
    id: 'reason',
    header: () => akMT('rasp.settings.licensing.refusals.columns.reason'),
    meta: { width: '32%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono">
        {getValue()}
      </AkTypography>
    ),
  }),

  refusalColumn.accessor('reason', {
    id: 'meaning',
    header: () => akMT('rasp.settings.licensing.refusals.columns.meaning'),
    meta: { width: '68%' },
    cell: ({ getValue }) => akMT(`rasp.settings.licensing.refusals.meaning.${getValue()}`),
  }),
]);

/**
 * Licensing: what expiry means, the ledger's key figures, the signing keys,
 * granting an entitlement, the ledger itself and the refusals the verdict
 * names.
 *
 * Granting needs `licence:issue` and revoking `licence:revoke`; reading needs
 * `licence:read`, and a refusal of the read is quoted where the ledger would be.
 * Expiry stops new wraps and telemetry ingest only: apps in the field keep
 * protecting, and the page says so first.
 */
export function RaspLicensingPage() {
  const organizationId = useRaspOrganizationId();
  const licences = useQuery(raspLicencesOptions(organizationId));
  const canIssue = useRaspCan('licence:issue');
  const canRevoke = useRaspCan('licence:revoke');

  const tally = tallyLicences(licences.data ?? []);
  const isCounting = licences.isPending;

  /* A refused ledger leaves every figure unknown rather than zero. */
  const figure = (count: number) =>
    licences.isSuccess ? formatRaspCount(count) : akMT('rasp.common.unknown');

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.settings.licensing.title')}
        subtitle={akMT('rasp.settings.licensing.subtitle')}
      />

      <AkAlert variant="info" role="note" data-test-rasp-licence-ladder>
        <AkAlertDescription>{akMT('rasp.settings.licensing.ladder')}</AkAlertDescription>
      </AkAlert>

      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.settings.licensing.tiles.active')}
          value={figure(tally.active.length)}
          footnote={
            licences.isSuccess &&
            akMT('rasp.settings.licensing.tiles.activeHint', { count: licences.data.length })
          }
          isLoading={isCounting}
        />

        <RaspStatTile
          label={akMT('rasp.settings.licensing.tiles.endingSoon')}
          value={figure(tally.endingSoon.length)}
          footnote={
            licences.isSuccess &&
            (tally.endingSoon.length > 0
              ? tally.endingSoon.map((row) => `${row.appId}, ${row.platform}`).join('; ')
              : akMT('rasp.settings.licensing.tiles.endingSoonNone'))
          }
          isLoading={isCounting}
        />

        <RaspStatTile
          label={akMT('rasp.settings.licensing.tiles.lapsed')}
          value={figure(tally.lapsed)}
          footnote={licences.isSuccess && akMT('rasp.settings.licensing.tiles.lapsedHint')}
          isLoading={isCounting}
        />
      </RaspStatTiles>

      <RaspLicenceKeysPanel />

      {canIssue && <RaspLicenceGrantPanel />}

      <RaspLicenceLedgerPanel licences={licences} canIssue={canIssue} canRevoke={canRevoke} />

      <RaspPanel
        title={akMT('rasp.settings.licensing.refusals.title')}
        note={akMT('rasp.settings.licensing.refusals.note')}
      >
        <AkTable
          columns={REFUSAL_COLUMNS}
          data={LICENCE_REFUSAL_REASONS.map((reason) => ({ reason }))}
          caption={akMT('rasp.settings.licensing.refusals.caption')}
          getRowId={(row) => row.reason}
        />

        <AkTypography variant="body2" color="textSecondary" className="px-4 py-3">
          {akMT('rasp.settings.licensing.refusals.footnote')}
        </AkTypography>
      </RaspPanel>
    </RaspPage>
  );
}
