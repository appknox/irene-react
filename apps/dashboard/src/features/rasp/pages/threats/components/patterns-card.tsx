import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiRaspThreatPattern } from '@irene/api/services/rasp';

import { Sparkline } from '@/components/sparkline';
import { TableSkeleton } from '@/components/table-skeleton';
import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspThreatPatternsOptions } from '@/features/rasp/queries/threats';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { SeverityPill } from './severity-pill';
import { DetailsButton, DetailsPlaceholder, PillPlaceholder } from './table-cells';
import { ThreatCard } from './threat-card';

/** The trend line's size, which its placeholder shares. */
const TREND = { width: 80, height: 24 };

const column = createAkTableColumns<ApiRaspThreatPattern>();

/** The card's columns, each with its own placeholder. */
const patternColumns = (onOpen: (id: string) => void) =>
  column.columns([
    column.accessor('detection', {
      header: () => akMT('rasp.threats.patterns.pattern'),
      meta: { width: '24%' },
      cell: ({ getValue }) => raspDetectionName(getValue()),
    }),

    column.accessor('severity', {
      header: () => akMT('rasp.threats.events.severity'),
      meta: { width: '12%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => <SeverityPill severity={getValue()} />,
    }),

    column.accessor('appId', {
      header: () => akMT('rasp.threats.patterns.app'),
      meta: { width: '24%' },
      cell: ({ getValue }) => (
        <span className="block truncate" title={getValue()}>
          {getValue()}
        </span>
      ),
    }),

    column.accessor('events', {
      header: () => akMT('rasp.threats.patterns.events'),
      meta: { width: '10%' },
      cell: ({ getValue }) => formatRaspCompactCount(getValue()),
    }),

    column.accessor('devices', {
      header: () => akMT('rasp.threats.patterns.devices'),
      meta: { width: '10%' },
      cell: ({ getValue }) => formatRaspCompactCount(getValue()),
    }),

    column.accessor('trend', {
      header: () => akMT('rasp.threats.patterns.trend'),
      meta: {
        width: '12%',
        placeholder: () => <AkSkeleton width={`${TREND.width}px`} height={`${TREND.height}px`} />,
      },
      cell: ({ getValue }) => (
        <Sparkline
          {...TREND}
          trend={getValue()}
          label={akMT('rasp.threats.patterns.trendLabel', {
            points: getValue().map(formatRaspCount).join(', '),
          })}
        />
      ),
    }),

    column.display({
      id: 'details',
      header: () => akMT('rasp.threats.patterns.details'),
      meta: { width: '8%', placeholder: DetailsPlaceholder },
      cell: ({ row: { original: pattern } }) => (
        <DetailsButton
          label={akMT('rasp.threats.patterns.open', { name: raspDetectionName(pattern.detection) })}
          onClick={() => onOpen(pattern.id)}
        />
      ),
    }),
  ]);

/** The detections that rose in the last 24 hours; each opens in the drawer. */
export function PatternsCard() {
  const { scope, openDrawer } = useThreatsSearch();
  const patterns = useQuery(raspThreatPatternsOptions(useRaspOrganizationId(), scope));
  const columns = useMemo(() => patternColumns((pattern) => openDrawer({ pattern })), [openDrawer]);
  const caption = akMT('rasp.threats.patterns.caption');

  return (
    <ThreatCard
      title={akMT('rasp.threats.patterns.title')}
      note={akMT('rasp.threats.last24Hours')}
      query={patterns}
      loadingLabel={akMT('rasp.threats.patterns.loading')}
      skeleton={<TableSkeleton columns={columns} caption={caption} className="min-w-200" />}
    >
      {(rows) =>
        rows.length === 0 ? (
          <RaspEmptyState title={akMT('rasp.threats.patterns.empty')} />
        ) : (
          <AkTable
            columns={columns}
            data={rows}
            caption={caption}
            getRowId={(pattern) => pattern.id}
            className="min-w-200"
          />
        )
      }
    </ThreatCard>
  );
}
