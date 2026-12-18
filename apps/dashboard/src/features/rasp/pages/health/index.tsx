import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RaspInstallsHeader } from '@/features/rasp/pages/installs/components/installs-header';
import { raspHealthOptions, raspTenantReadinessOptions } from '@/features/rasp/queries/installs';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspHealthReadiness } from './components/health-readiness';
import { RaspHealthTiles } from './components/health-tiles';

/**
 * The fleet's health: operational signals, not attacks, derived from the
 * installs and the events already sent, and the tenant's readiness.
 *
 * The figures are read again every 20 seconds; the readiness is read on its
 * own, so a refusal of one leaves the other showing. A silent install is
 * never said to be unprotected: protection keeps running on the device.
 */
export function RaspHealthPage() {
  const organizationId = useRaspOrganizationId();
  const health = useQuery(raspHealthOptions(organizationId));
  const readiness = useQuery(raspTenantReadinessOptions(organizationId));

  return (
    <RaspPage>
      <RaspInstallsHeader freshness={raspFreshnessOf(health, readiness)} />

      {health.isPending && <RaspLoadingState />}

      {health.isError && (
        <RaspErrorState error={health.error} onRetry={() => void health.refetch()} />
      )}

      {health.data && (
        <>
          <AkAlert variant="info" data-test-rasp-health-note>
            <AkAlertDescription>
              {akMT('rasp.installs.health.note', {
                label: health.data.label,
                time: dayjs(health.data.computedAt).format('HH:mm:ss'),
              })}
            </AkAlertDescription>
          </AkAlert>

          <RaspHealthTiles health={health.data} />
        </>
      )}

      <RaspHealthReadiness readiness={readiness} />
    </RaspPage>
  );
}
