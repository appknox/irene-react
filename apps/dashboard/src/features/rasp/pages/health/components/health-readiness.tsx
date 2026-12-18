import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspTenantReadiness } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';

/** The lifecycle state of a tenant that serves its devices. */
const ACTIVE_STATE = 'active';

/**
 * Whether the tenant is ready: active, with a policy signing key.
 *
 * @param readiness - The tenant's readiness.
 * @returns True when both hold.
 */
const isReady = ({ state, signingKeyReady }: ApiRaspTenantReadiness) =>
  state === ACTIVE_STATE && signingKeyReady;

/**
 * The tenant's readiness, carried over from tenant setup: its name, its
 * lifecycle state and whether its policy signing key exists.
 *
 * @param props.readiness - The readiness query.
 */
export function RaspHealthReadiness({
  readiness,
}: Readonly<{ readiness: UseQueryResult<ApiRaspTenantReadiness> }>) {
  const { data } = readiness;

  return (
    <RaspPanel
      title={akMT('rasp.installs.health.readiness')}
      note={akMT('rasp.installs.health.readinessNote')}
      actions={
        data && (
          <RaspStatusChip
            status={isReady(data) ? 'ok' : 'warned'}
            label={
              isReady(data)
                ? akMT('rasp.installs.health.ready')
                : akMT('rasp.installs.health.notReady')
            }
          />
        )
      }
    >
      {readiness.isPending && <RaspLoadingState />}

      {readiness.isError && (
        <RaspErrorState error={readiness.error} onRetry={() => void readiness.refetch()} />
      )}

      {data && (
        <RaspPanelBody>
          <RaspKeyValues
            rows={[
              { id: 'tenant', label: akMT('rasp.installs.health.tenant'), value: data.name },
              { id: 'state', label: akMT('rasp.installs.health.state'), value: data.state },
              {
                id: 'signing-key',
                label: akMT('rasp.installs.health.signingKey'),
                value: (
                  <span className="flex flex-col gap-1">
                    <span>
                      {data.signingKeyReady
                        ? akMT('rasp.installs.health.signingKeyReady')
                        : akMT('rasp.installs.health.signingKeyPending')}
                    </span>

                    <AkTypography tag="span" variant="body2" color="textSecondary">
                      {akMT('rasp.installs.health.signingKeyHint')}
                    </AkTypography>
                  </span>
                ),
              },
            ]}
          />
        </RaspPanelBody>
      )}
    </RaspPanel>
  );
}
