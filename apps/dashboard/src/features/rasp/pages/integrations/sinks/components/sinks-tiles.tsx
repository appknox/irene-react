import { akMT } from '@irene/translations/intl';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { formatRaspCount } from '@/features/rasp/utils/format';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

/** Props for `RaspSinksTiles`. */
interface RaspSinksTilesProps {
  sinks: ApiRaspIntegrationRow[];
  isLoading: boolean;
}

/**
 * The sinks' key figures: how many are connected and how many need attention,
 * what they delivered, and the failures they counted. Each is summed from the
 * sinks' own counters; a figure the API does not report, such as a 24-hour
 * window or dead letters across sinks, is not shown.
 *
 * @param props.sinks - The sinks.
 * @param props.isLoading - Stands placeholders in while the sinks are read.
 */
export function RaspSinksTiles({ sinks, isLoading }: Readonly<RaspSinksTilesProps>) {
  const connected = sinks.filter((sink) => sink.state === 'active').length;
  const delivered = sinks.reduce((sum, sink) => sum + sink.delivered, 0);
  const failures = sinks.reduce((sum, sink) => sum + sink.failures, 0);

  return (
    <RaspStatTiles>
      <RaspStatTile
        label={akMT('rasp.integrations.sinks.connected')}
        isLoading={isLoading}
        value={akMT('rasp.integrations.sinks.connectedValue', {
          connected: formatRaspCount(connected),
          total: formatRaspCount(sinks.length),
        })}
        footnote={akMT('rasp.integrations.sinks.needAttention', {
          count: sinks.length - connected,
        })}
      />

      <RaspStatTile
        label={akMT('rasp.integrations.sinks.delivered')}
        isLoading={isLoading}
        value={formatRaspCount(delivered)}
        footnote={akMT('rasp.integrations.sinks.deliveredFootnote', { count: sinks.length })}
      />

      <RaspStatTile
        label={akMT('rasp.integrations.sinks.failures')}
        isLoading={isLoading}
        value={formatRaspCount(failures)}
        footnote={akMT('rasp.integrations.sinks.failuresFootnote')}
      />
    </RaspStatTiles>
  );
}
