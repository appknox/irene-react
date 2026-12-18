import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import type { ApiRaspQuarantineRow, ApiRaspQuarantineSummary } from '@irene/api/services/rasp';

import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { countRaspHeldReports, raspQuarantineTotal } from '@/features/rasp/pages/quarantine/utils';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { formatRelativeTime } from '@/utils/relative-time';

/** Props for `RaspQuarantineTiles`. */
interface RaspQuarantineTilesProps {
  summary: UseQueryResult<ApiRaspQuarantineSummary>;
  rows: UseQueryResult<ApiRaspQuarantineRow[]>;
}

/**
 * The key figures of the quarantine: how many installs were refused, how many
 * of their reports the newest refusals hold, and when the last one came. A
 * figure whose read was refused reads as a dash.
 *
 * @param props.summary - The quarantine summary.
 * @param props.rows - The newest refusals.
 */
export function RaspQuarantineTiles({ summary, rows }: Readonly<RaspQuarantineTilesProps>) {
  const none = akMT('rasp.common.none');
  const refusals = rows.data ?? [];
  const [latest] = refusals;
  const held = refusals.reduce((sum, row) => sum + countRaspHeldReports(row.payload), 0);

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.installs.quarantine.refusedInstalls')}
        value={summary.data ? formatRaspCount(raspQuarantineTotal(summary.data)) : none}
        isLoading={summary.isPending}
        footnote={akMT('rasp.installs.quarantine.refusedHint')}
      />

      <RaspStatTile
        label={akMT('rasp.installs.quarantine.reportsHeld')}
        value={rows.data ? formatRaspCount(held) : none}
        isLoading={rows.isPending}
        footnote={akMT('rasp.installs.quarantine.reportsHeldHint', { count: refusals.length })}
      />

      <RaspStatTile
        label={akMT('rasp.installs.quarantine.lastRefusal')}
        value={latest?.receivedAt ? formatRelativeTime(latest.receivedAt) : none}
        isLoading={rows.isPending}
        footnote={latest ? latest.reasonCode : akMT('rasp.installs.quarantine.lastRefusalNone')}
      />
    </RaspStatTiles>
  );
}
