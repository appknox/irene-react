import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import type { ApiRaspEventsDigest, ApiRaspOverviewRow } from '@irene/api/services/rasp';

import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspCount, formatRaspMetric } from '@/features/rasp/utils/format';

/** Props for `RaspAppsTiles`. */
interface RaspAppsTilesProps {
  appCount: number;
  digest: UseQueryResult<ApiRaspEventsDigest>;
  overview: UseQueryResult<ApiRaspOverviewRow>;
}

/**
 * The detections of the last day: the production window's count when it is
 * read, the digest's while it is not, and a dash when neither answered.
 *
 * @param overview - The production window.
 * @param digest - The last day's digest.
 * @returns The figure to show.
 */
function detectionsOf(overview?: ApiRaspOverviewRow, digest?: ApiRaspEventsDigest) {
  const detections = overview?.metrics.acceptedDetections ?? digest?.detections24h;

  return detections === undefined ? akMT('rasp.common.none') : formatRaspCount(detections);
}

/**
 * What the denied-effects figure rests on: nothing while the window is unread,
 * and once it is, either the runtime's effect receipts or their absence.
 *
 * @param metrics - The window's metrics, undefined until it answers.
 * @returns The footnote.
 */
function effectHintOf(metrics?: ApiRaspOverviewRow['metrics']) {
  if (!metrics) {
    return akMT('rasp.apps.list.effectNeedsReceipt');
  }

  return metrics.observedDeniedEffects === null
    ? akMT('rasp.common.effectNeverClaimed')
    : akMT('rasp.apps.list.effectsFromReceipts');
}

/**
 * The key figures above the apps: what is enrolled, what was detected in the
 * last day and from how many installs, and the two figures no contract
 * measures yet, which read as unknown rather than zero.
 *
 * @param props.appCount - How many apps are enrolled.
 * @param props.digest - The last day's digest, the fallback for the window's counts.
 * @param props.overview - The production window.
 */
export function RaspAppsTiles({ appCount, digest, overview }: Readonly<RaspAppsTilesProps>) {
  const metrics = overview.data?.metrics;
  const unknown = akMT('rasp.common.unknown');
  const installsReported = metrics?.uniqueInstalls ?? digest.data?.devices24h ?? 0;

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.apps.list.registeredApps')}
        value={formatRaspCount(appCount)}
        footnote={akMT('rasp.apps.list.registeredAppsHint')}
      />

      <RaspStatTile
        label={akMT('rasp.apps.list.detections24h')}
        value={detectionsOf(overview.data, digest.data)}
        footnote={
          overview.isLoading
            ? akMT('rasp.apps.list.counting')
            : akMT('rasp.apps.list.installsReported', { count: installsReported })
        }
      />

      <RaspStatTile
        label={akMT('rasp.apps.list.deniedEffects')}
        value={formatRaspMetric(metrics?.observedDeniedEffects, unknown)}
        footnote={effectHintOf(metrics)}
      />

      <RaspStatTile
        label={akMT('rasp.apps.list.activeInstalls')}
        value={formatRaspMetric(metrics?.activeInstalls, unknown)}
        footnote={akMT('rasp.apps.list.activeInstallsHint')}
      />

      <RaspStatTile
        label={akMT('rasp.apps.list.quarantinedInstalls')}
        value={akMT('rasp.common.none')}
        footnote={
          <AkRouterLink to="/dashboard/rasp/installs/quarantine">
            {akMT('rasp.apps.list.cloneStory')}
          </AkRouterLink>
        }
      />
    </RaspStatTiles>
  );
}
