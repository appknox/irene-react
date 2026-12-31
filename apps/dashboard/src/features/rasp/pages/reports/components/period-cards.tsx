import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspReportApp, ApiRaspReportPeriod } from '@irene/api/services/rasp';

import {
  FigureCells,
  type ThreatFigure,
} from '@/features/rasp/pages/threats/components/figure-cells';

import {
  RankedList,
  RankedListSkeleton,
} from '@/features/rasp/pages/threats/components/ranked-list';

import {
  raspDetectionName,
  SEVERITY_FILL,
  threatChange,
} from '@/features/rasp/pages/threats/utils';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { PlatformCell } from '@/features/rasp/pages/apps/components/apps-cells';
import { SeverityChart } from '@/features/rasp/pages/threats/components/severity-chart';
import { StackedChartSkeleton } from '@/features/rasp/pages/threats/components/stacked-chart';
import { ThreatCard } from '@/features/rasp/pages/threats/components/threat-card';
import { raspReportPeriodOptions } from '@/features/rasp/queries/reports';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

import { daysText, describeReportBar } from '../utils';

/** A share, or a dash without detections to take it of. */
const shareText = (share: number | null) =>
  share === null
    ? akMT('rasp.common.none')
    : akMT('rasp.threats.percent', { value: Math.round(share) });

/** The four figures; without a period they are the labels alone. */
function figuresOf(period?: ApiRaspReportPeriod): ThreatFigure[] {
  const before = period?.previous;
  const quiet = period?.apps.filter(({ detections }) => detections === 0).length ?? 0;

  return [
    {
      id: 'detections',
      label: akMT('rasp.threats.summary.detections'),
      value: period && formatRaspCompactCount(period.detections),
      note: period && akMT('rasp.reports.period.acrossApps', { count: period.apps.length - quiet }),
      change: period && threatChange(period.detections, before?.detections),
    },
    {
      id: 'devices',
      label: akMT('rasp.threats.summary.devices'),
      value: period && formatRaspCompactCount(period.devicesAffected),
      note: akMT('rasp.reports.period.devicesNote'),
      change: period && threatChange(period.devicesAffected, before?.devicesAffected),
    },
    {
      id: 'blocked',
      label: akMT('rasp.threats.summary.blocked'),
      value: period && shareText(period.blockedShare),
      note: period && akMT('rasp.reports.period.blockedNote', { count: period.blocked }),
      change:
        period &&
        threatChange(period.blockedShare, before?.blockedShare, {
          isShare: true,
          isMoreBetter: true,
        }),
    },
    {
      id: 'apps',
      label: akMT('rasp.reports.period.appsCovered'),
      value: period && formatRaspCount(period.apps.length),
      note: period && akMT('rasp.reports.period.appsNote', { count: quiet }),
    },
  ];
}

const column = createAkTableColumns<ApiRaspReportApp>();

/** The figures of each app the report covers. */
const APP_COLUMNS = column.columns([
  column.accessor('appId', {
    header: () => akMT('rasp.reports.period.columns.app'),
    meta: { width: '36%' },
    cell: ({ row: { original: app } }) => (
      <span className="flex min-w-0 items-center gap-3">
        <PlatformCell platform={app.platform} />

        <span className="truncate" title={app.appId}>
          {app.appId}
        </span>
      </span>
    ),
  }),

  column.accessor('detections', {
    header: () => akMT('rasp.reports.period.columns.detections'),
    meta: { width: '14%' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  column.accessor('devicesAffected', {
    header: () => akMT('rasp.reports.period.columns.devices'),
    meta: { width: '16%' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  column.accessor('blockedShare', {
    header: () => akMT('rasp.reports.period.columns.blocked'),
    meta: { width: '12%' },
    cell: ({ getValue }) => shareText(getValue()),
  }),

  column.accessor('topDetection', {
    header: () => akMT('rasp.reports.period.columns.topDetection'),
    meta: { width: '22%' },
    cell: ({ getValue }) => {
      const detection = getValue();

      return detection ? raspDetectionName(detection) : akMT('rasp.common.none');
    },
  }),
]);

/**
 * What a report says about the latest period that ended: its figures against
 * the period before, the detections over time, the most frequent, and by app.
 *
 * @param props.reportId - The report.
 */
export function PeriodCards({ reportId }: Readonly<{ reportId: string }>) {
  const period = useQuery(raspReportPeriodOptions(useRaspOrganizationId(), reportId));
  const loadingLabel = akMT('rasp.reports.period.loading');
  const days = period.data && daysText(period.data.firstDay, period.data.lastDay);

  return (
    <>
      <ThreatCard
        title={akMT('rasp.reports.period.figures')}
        note={days}
        query={period}
        loadingLabel={loadingLabel}
        skeleton={
          <>
            <FigureCells figures={figuresOf()} />

            <div className="h-9.5 border-t border-border" />
          </>
        }
      >
        {(data) => (
          <>
            <FigureCells figures={figuresOf(data)} />

            <AkTypography
              variant="body2"
              color="textSecondary"
              className="border-t border-border px-4 py-2"
            >
              {data.previous
                ? akMT('rasp.reports.period.changeAgainst', {
                    days: daysText(data.previous.firstDay, data.previous.lastDay),
                  })
                : akMT('rasp.reports.period.changeNone')}
            </AkTypography>
          </>
        )}
      </ThreatCard>

      {/* The first card says what went wrong, once for all of them. */}
      {(period.isPending || period.data) && (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ThreatCard
              title={akMT('rasp.threats.chart.title')}
              query={period}
              loadingLabel={loadingLabel}
              skeleton={<StackedChartSkeleton />}
            >
              {(data) => (
                <SeverityChart
                  buckets={data.buckets}
                  describe={(bucket, at) => describeReportBar(data, bucket, at)}
                />
              )}
            </ThreatCard>

            <ThreatCard
              title={akMT('rasp.reports.period.topDetections')}
              query={period}
              loadingLabel={loadingLabel}
              skeleton={<RankedListSkeleton />}
            >
              {({ topDetections }) =>
                topDetections.length === 0 ? (
                  <RaspEmptyState title={akMT('rasp.reports.period.noDetections')} />
                ) : (
                  <RankedList
                    rows={topDetections.map(({ detection, severity, count }) => ({
                      id: detection,
                      name: raspDetectionName(detection),
                      count,
                      fill: SEVERITY_FILL[severity],
                    }))}
                  />
                )
              }
            </ThreatCard>
          </div>

          <ThreatCard
            title={akMT('rasp.reports.period.appsTitle')}
            query={period}
            loadingLabel={loadingLabel}
            skeleton={
              <TableSkeleton
                columns={APP_COLUMNS}
                caption={akMT('rasp.reports.period.appsTitle')}
                className="min-w-200"
              />
            }
          >
            {({ apps }) => (
              <AkTable
                columns={APP_COLUMNS}
                data={apps}
                caption={akMT('rasp.reports.period.appsTitle')}
                emptyState={akMT('rasp.reports.period.noApps')}
                getRowId={({ appId }) => appId}
                className="min-w-200"
              />
            )}
          </ThreatCard>
        </>
      )}
    </>
  );
}
