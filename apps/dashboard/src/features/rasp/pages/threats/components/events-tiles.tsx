import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspCount } from '@/features/rasp/utils/format';
import type { ApiRaspEventsDigest } from '@irene/api/services/rasp';

/**
 * The last day's figures above the stream, from the digest: how many events
 * the devices reported, and from how many installs. A refused digest reads as
 * a dash, never as 0. Their share of active installs is not drawn, since no
 * contract measures active installs yet.
 *
 * @param props.digest - The last day's digest.
 */
export function RaspEventsTiles({
  digest,
}: Readonly<{ digest: UseQueryResult<ApiRaspEventsDigest> }>) {
  const none = akMT('rasp.common.none');

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.threats.events.events24h')}
        value={digest.data ? formatRaspCount(digest.data.detections24h) : none}
        footnote={akMT('rasp.threats.events.events24hHint')}
        isLoading={digest.isLoading}
      />

      <RaspStatTile
        label={akMT('rasp.threats.events.installsAffected')}
        value={digest.data ? formatRaspCount(digest.data.devices24h) : none}
        footnote={akMT('rasp.threats.events.installsAffectedHint')}
        isLoading={digest.isLoading}
      />
    </RaspStatTiles>
  );
}
