import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspCurrentPolicy } from '@irene/api/services/rasp';

import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspCount } from '@/features/rasp/utils/format';

/** Props for `RaspPolicyTiles`. */
interface RaspPolicyTilesProps {
  policy: UseQueryResult<ApiRaspCurrentPolicy | null>;
  draftCount: number;
  monitoring: number;
  threatCount: number;
  waiting?: number;
}

/**
 * The key figures of an app's policy: the live version, the draft, the
 * requests waiting for a second operator and how many threats only monitor.
 *
 * @param props.policy - The live policy query; null data when the app has none.
 * @param props.draftCount - How many rules the draft sets.
 * @param props.monitoring - How many threats the live policy only monitors.
 * @param props.threatCount - How many threats the catalog holds.
 * @param props.waiting - The app's policy requests waiting for approval; left out when the member cannot read approvals.
 */
export function RaspPolicyTiles({
  policy,
  draftCount,
  monitoring,
  threatCount,
  waiting,
}: Readonly<RaspPolicyTilesProps>) {
  const live = policy.data;

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.policy.tiles.live')}
        isLoading={policy.isPending}
        value={
          live ? akMT('rasp.policy.version', { version: live.version }) : akMT('rasp.common.none')
        }
        footnote={
          live
            ? akMT('rasp.policy.tiles.liveRollout', { percent: live.rolloutPercent })
            : policy.isSuccess && akMT('rasp.policy.tiles.noLive')
        }
      />

      <RaspStatTile
        label={akMT('rasp.policy.tiles.draft')}
        value={akMT('rasp.policy.ruleCount', { count: draftCount })}
        footnote={akMT('rasp.policy.tiles.draftHint')}
      />

      {waiting !== undefined && (
        <RaspStatTile
          label={akMT('rasp.policy.tiles.waiting')}
          value={formatRaspCount(waiting)}
          footnote={
            <AkRouterLink to="/dashboard/rasp/approvals">
              {akMT('rasp.policy.tiles.openApprovals')}
            </AkRouterLink>
          }
        />
      )}

      <RaspStatTile
        label={akMT('rasp.policy.tiles.monitoring')}
        isLoading={policy.isPending}
        value={formatRaspCount(monitoring)}
        footnote={akMT('rasp.policy.tiles.monitoringHint', { count: threatCount })}
      />
    </RaspStatTiles>
  );
}
