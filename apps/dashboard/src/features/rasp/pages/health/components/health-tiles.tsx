import { akMT } from '@irene/translations/intl';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspShare } from '@/features/rasp/pages/health/utils';
import { formatRaspCount } from '@/features/rasp/utils/format';
import type { ApiRaspHealthRow } from '@irene/api/services/rasp';

/**
 * The fleet's five operational signals: installs reporting and silent, each
 * as a share of the registered installs, telemetry gaps, the policy versions
 * served and the day's events.
 *
 * @param props.health - The health figures.
 */
export function RaspHealthTiles({ health }: Readonly<{ health: ApiRaspHealthRow }>) {
  const registered = health.installsRegistered;
  const unknown = akMT('rasp.common.unknown');

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.installs.health.reporting')}
        value={formatRaspCount(health.installsReporting24h)}
        footnote={akMT('rasp.installs.health.reportingHint', {
          share: formatRaspShare(health.installsReporting24h, registered, unknown),
          total: registered,
        })}
      />

      <RaspStatTile
        label={akMT('rasp.installs.health.silent')}
        value={formatRaspCount(health.installsSilent24h)}
        footnote={akMT('rasp.installs.health.silentHint', {
          share: formatRaspShare(health.installsSilent24h, registered, unknown),
        })}
      />

      <RaspStatTile
        label={akMT('rasp.installs.health.gaps')}
        value={formatRaspCount(health.telemetryGaps)}
        footnote={akMT('rasp.installs.health.gapsHint')}
      />

      <RaspStatTile
        label={akMT('rasp.installs.health.versions')}
        value={formatRaspCount(health.policyVersionsServed)}
        footnote={akMT('rasp.installs.health.versionsHint')}
      />

      <RaspStatTile
        label={akMT('rasp.installs.health.events')}
        value={formatRaspCount(health.events24h)}
        footnote={akMT('rasp.installs.health.eventsHint')}
      />
    </RaspStatTiles>
  );
}
