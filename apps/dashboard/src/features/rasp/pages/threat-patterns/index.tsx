import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  RASP_PATTERN_WINDOWS,
  raspPatternsOptions,
  type RaspPatternWindow,
} from '@/features/rasp/queries/threats';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspThreatsHeader } from '../threats/components/threats-header';
import { RaspPatternsTable } from './components/patterns-table';

/**
 * The Patterns tab of Threats: emerging threats clustered from the events of a
 * window. A pattern is a view of what the devices already reported, never a
 * detection itself; its drill lands on the real events of its threat and app.
 *
 * The patterns are read again every 20 seconds.
 */
export function RaspThreatPatternsPage() {
  const organizationId = useRaspOrganizationId();
  const [windowHours, setWindowHours] = useState<RaspPatternWindow>(RASP_PATTERN_WINDOWS[0]);
  const patterns = useQuery(raspPatternsOptions(organizationId, windowHours));

  const rows = patterns.data?.patterns ?? [];
  const threshold = patterns.data?.threshold;
  const none = akMT('rasp.common.none');
  const windowLabel = akMT(`rasp.threats.patterns.window.h${windowHours}`);

  return (
    <RaspPage>
      <RaspThreatsHeader freshness={raspFreshnessOf(patterns)} />

      <AkAlert variant="info" data-test-rasp-patterns-honesty>
        <AkAlertDescription>
          {akMT('rasp.threats.patterns.honesty', {
            labelling: patterns.data?.labelling ?? akMT('rasp.threats.patterns.defaultLabelling'),
          })}
        </AkAlertDescription>
      </AkAlert>

      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.threats.patterns.clusters')}
          value={patterns.data ? formatRaspCount(rows.length) : none}
          footnote={akMT('rasp.threats.patterns.clustersHint', { window: windowLabel })}
          isLoading={patterns.isLoading}
        />

        <RaspStatTile
          label={akMT('rasp.threats.patterns.eventsInClusters')}
          value={
            patterns.data
              ? formatRaspCount(rows.reduce((sum, pattern) => sum + pattern.count, 0))
              : none
          }
          footnote={akMT('rasp.threats.patterns.eventsInClustersHint')}
          isLoading={patterns.isLoading}
        />
      </RaspStatTiles>

      <RaspPanel
        title={akMT('rasp.threats.patterns.title')}
        note={akMT('rasp.threats.patterns.note')}
      >
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 py-3">
          <div className="flex w-60 flex-col gap-1">
            <AkLabel id="rasp-patterns-window-label" size="small">
              {akMT('rasp.threats.patterns.windowLabel')}
            </AkLabel>

            <AkSelect
              value={String(windowHours)}
              onValueChange={(value) =>
                setWindowHours(
                  RASP_PATTERN_WINDOWS.find((hours) => String(hours) === value) ?? windowHours
                )
              }
            >
              <AkSelectTrigger aria-labelledby="rasp-patterns-window-label" className="h-9 w-full">
                <AkSelectValue />
              </AkSelectTrigger>

              <AkSelectContent position="popper">
                {RASP_PATTERN_WINDOWS.map((hours) => (
                  <AkSelectItem key={hours} value={String(hours)}>
                    {akMT(`rasp.threats.patterns.window.h${hours}`)}
                  </AkSelectItem>
                ))}
              </AkSelectContent>
            </AkSelect>
          </div>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.threats.patterns.summary', {
              count: rows.length,
              threshold: threshold ?? none,
            })}
          </AkTypography>
        </div>

        {patterns.isPending && <RaspLoadingState />}

        {patterns.isError && (
          <RaspErrorState error={patterns.error} onRetry={() => void patterns.refetch()} />
        )}

        {patterns.isSuccess && rows.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.threats.patterns.emptyTitle')}
            hint={akMT('rasp.threats.patterns.emptyHint', {
              threshold: patterns.data.threshold,
            })}
          />
        )}

        {rows.length > 0 && <RaspPatternsTable patterns={rows} />}
      </RaspPanel>
    </RaspPage>
  );
}
