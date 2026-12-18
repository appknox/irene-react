import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspRiskPage } from '@irene/api/services/rasp';

import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspMetric } from '@/features/rasp/utils/format';
import type { RaspInstallState } from '@/features/rasp/queries/installs';

/** Props for `RaspInstallsTiles`. */
interface RaspInstallsTilesProps {
  counts: Record<RaspInstallState, UseQueryResult<number | undefined>>;
  risk: UseQueryResult<ApiRaspRiskPage>;
}

/**
 * The key figures above the installs: how many stand in each state, and how
 * many the events score as risky. A figure whose read was refused, or whose
 * answer carried no total, reads as a dash rather than 0.
 *
 * @param props.counts - The count of each state, as its own query.
 * @param props.risk - The risk read.
 */
export function RaspInstallsTiles({ counts, risk }: Readonly<RaspInstallsTilesProps>) {
  const none = akMT('rasp.common.none');
  const scored = risk.data?.installs ?? [];

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.installs.list.states.registered')}
        value={formatRaspMetric(counts.registered.data, none)}
        isLoading={counts.registered.isPending}
        footnote={akMT('rasp.installs.list.registeredHint')}
      />

      <RaspStatTile
        label={akMT('rasp.installs.list.riskyInstalls')}
        value={
          risk.data ? formatRaspMetric(scored.filter((entry) => entry.risky).length, none) : none
        }
        isLoading={risk.isPending}
        footnote={
          risk.data &&
          akMT('rasp.installs.list.riskyHint', {
            count: scored.length,
            rule: risk.data.formula.riskyWhen,
          })
        }
      />

      <RaspStatTile
        label={akMT('rasp.installs.list.states.quarantined')}
        value={formatRaspMetric(counts.quarantined.data, none)}
        isLoading={counts.quarantined.isPending}
        footnote={
          <>
            {akMT('rasp.installs.list.quarantinedHint')}{' '}
            <AkRouterLink to="/dashboard/rasp/installs/quarantine">
              {akMT('rasp.installs.list.openQuarantine')}
            </AkRouterLink>
          </>
        }
      />

      <RaspStatTile
        label={akMT('rasp.installs.list.states.revoked')}
        value={formatRaspMetric(counts.revoked.data, none)}
        isLoading={counts.revoked.isPending}
        footnote={akMT('rasp.installs.list.revokedHint')}
      />
    </RaspStatTiles>
  );
}
