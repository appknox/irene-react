import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAccordion } from '@irene/ui/ak-accordion';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspCapabilityRow } from '@irene/api/services/rasp';

import {
  RaspStatusChip,
  RaspTag,
  type RaspStatus,
} from '@/features/rasp/components/rasp-status-chip';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppCapabilitiesOptions } from '@/features/rasp/queries/apps';

/** The status of each support verdict: unverified is a warning, never green, never hidden. */
const SUPPORT_STATUSES: Record<string, RaspStatus> = {
  available: 'ok',
  unsupported: 'blocked',
};

const capabilityColumn = createAkTableColumns<ApiRaspCapabilityRow>();

const CAPABILITY_COLUMNS = capabilityColumn.columns([
  capabilityColumn.accessor('support', {
    header: () => akMT('rasp.apps.capabilities.columns.support'),
    meta: { width: '16%' },
    cell: ({ getValue }) => (
      <RaspStatusChip status={SUPPORT_STATUSES[getValue()] ?? 'warned'} label={getValue()} />
    ),
  }),

  capabilityColumn.accessor('id', {
    header: () => akMT('rasp.apps.capabilities.columns.capability'),
    meta: { width: '32%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" className="font-mono break-all">
        {getValue()}
      </AkTypography>
    ),
  }),

  capabilityColumn.accessor('mode', {
    header: () => akMT('rasp.apps.capabilities.columns.mode'),
    meta: { width: '16%' },
    cell: ({ getValue }) => <RaspTag label={getValue()} />,
  }),

  capabilityColumn.accessor('requiresHostHook', {
    header: () => akMT('rasp.apps.capabilities.columns.hostHook'),
    meta: { width: '18%' },
    cell: ({ getValue }) =>
      getValue() ? (
        <RaspStatusChip status="warned" label={akMT('rasp.apps.capabilities.requiresHostHook')} />
      ) : (
        akMT('rasp.apps.capabilities.noHostHook')
      ),
  }),

  capabilityColumn.accessor('evidenceRef', {
    header: () => akMT('rasp.apps.capabilities.columns.evidence'),
    meta: { width: '18%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" color="textSecondary" className="font-mono">
        {`${getValue().source}@${getValue().commit.slice(0, 8)}`}
      </AkTypography>
    ),
  }),
]);

/**
 * What the chosen app may claim, shown before any choice is made, so no
 * unsupported or unverified protection is ever offered as available: every
 * entry is unverified until a versioned manifest is published, the carrier is
 * the one the rows derive, and a prevention names the host hook it needs.
 *
 * @param props.appId - The app the build is for.
 */
export function RaspProtectCapabilities({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const catalog = useQuery(raspAppCapabilitiesOptions(organizationId, appId));
  const isDerived = catalog.data?.carrierState === 'derived';
  const items = catalog.data?.items ?? [];

  return (
    <RaspPanel
      title={akMT('rasp.apps.capabilities.title')}
      actions={
        catalog.isSuccess && (
          <RaspStatusChip
            status={isDerived ? 'ok' : 'warned'}
            label={
              isDerived
                ? akMT('rasp.apps.capabilities.carrierDerived')
                : akMT('rasp.apps.capabilities.carrierUnknown')
            }
          />
        )
      }
    >
      {catalog.isPending && <RaspLoadingState />}

      {catalog.isError && (
        <RaspErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />
      )}

      {catalog.isSuccess && (
        <RaspPanelBody>
          <AkAlert variant="warning">
            <AkAlertDescription>
              {akMT('rasp.apps.capabilities.summary', { count: items.length })}
            </AkAlertDescription>
          </AkAlert>

          <div className="flex flex-wrap gap-2" data-test-rasp-capability-counts>
            <RaspTag label={akMT('rasp.apps.capabilities.measured', { count: items.length })} />

            <RaspStatusChip
              status="warned"
              label={akMT('rasp.apps.capabilities.preventionCandidates', {
                count: items.filter((item) => item.mode === 'operation-denial').length,
              })}
            />

            <RaspStatusChip
              status="warned"
              label={akMT('rasp.apps.capabilities.requiringHostHook', {
                count: items.filter((item) => item.requiresHostHook).length,
              })}
            />

            <RaspStatusChip
              status="ok"
              label={akMT('rasp.apps.capabilities.verified', { count: 0 })}
            />
          </div>

          <AkAccordion
            summaryText={akMT('rasp.apps.capabilities.entries', { count: items.length })}
            headingLevel={3}
          >
            <AkTable
              columns={CAPABILITY_COLUMNS}
              data={items}
              caption={akMT('rasp.apps.capabilities.title')}
              getRowId={(item) => item.id}
              wrapperClassName="max-h-[260px] overflow-y-auto"
            />
          </AkAccordion>
        </RaspPanelBody>
      )}
    </RaspPanel>
  );
}
