import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';

import {
  RASP_THREAT_SEVERITIES,
  type ApiRaspThreatBucket,
  type ApiRaspThreatChart,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import {
  axisTop,
  bucketTotal,
  describeBucket,
  SEVERITY_FILL,
} from '@/features/rasp/pages/threats/utils';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspThreatChartOptions } from '@/features/rasp/queries/threats';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { ThreatCard } from './threat-card';

/** Up to this many bars there is room for a total above each. */
const MOST_TOTALS = 7;

/** How many bars share one label below the axis: every 3 hours, every day, or every 4th day. */
const labelEvery = ({ bucketHours, buckets }: ApiRaspThreatChart) => {
  if (bucketHours === 1) {
    return 3;
  }

  return buckets.length > MOST_TOTALS ? 4 : 1;
};

/** The policies published during one bar's hour or day, a line each. */
const policiesIn = ({ policies, bucketHours }: ApiRaspThreatChart, start: string) => {
  const from = dayjs(start);
  const to = from.add(bucketHours, 'hour');

  return policies
    .filter(({ publishedAt }) => {
      const at = dayjs(publishedAt);

      return !at.isBefore(from) && at.isBefore(to);
    })
    .map(({ version, appId }) => akMT('rasp.threats.chart.policy', { version, app: appId }));
};

/** The counts of a bar, a line per severity it has. */
const countsOf = (bucket: ApiRaspThreatBucket) =>
  RASP_THREAT_SEVERITIES.filter((severity) => bucket[severity] > 0).map((severity) =>
    akMT('rasp.threats.chart.total', {
      severity: akMT(`rasp.common.severity.${severity}`),
      count: formatRaspCount(bucket[severity]),
    })
  );

/** One bar: Critical at the bottom, and its counts on hover, on focus and in words. */
function ChartBar({
  bucket,
  top,
  time,
  policies,
  hasTotal,
}: Readonly<{
  bucket: ApiRaspThreatBucket;
  top: number;
  time: string;
  policies: string[];
  hasTotal: boolean;
}>) {
  const total = bucketTotal(bucket);
  const lines = [...countsOf(bucket), ...policies];

  const label = akMT('rasp.threats.chart.bar', {
    time,
    total,
    parts: lines.length > 0 ? `. ${lines.join(', ')}` : '',
  });

  return (
    <AkTooltip
      title={
        <span className="flex flex-col">
          <strong>{time}</strong>

          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}

          {total === 0 && <span>{formatRaspCount(0)}</span>}
        </span>
      }
    >
      <button
        type="button"
        aria-label={label}
        className="
          flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end rounded-sm
          outline-none
          hover:bg-hover-light
          focus-visible:ring-2 focus-visible:ring-ring
        "
        data-test-rasp-chart-bar
      >
        {hasTotal && (
          <span aria-hidden className="mb-1 text-sm" data-test-rasp-chart-total>
            {formatRaspCompactCount(total)}
          </span>
        )}

        <span
          aria-hidden
          className="flex w-3/5 max-w-8 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm"
          style={{ height: `${(total / top) * 85}%` }}
        >
          {RASP_THREAT_SEVERITIES.filter((severity) => bucket[severity] > 0).map((severity) => (
            <span
              key={severity}
              className={cn('min-h-px w-full', SEVERITY_FILL[severity])}
              style={{ flexGrow: bucket[severity], flexBasis: 0 }}
              data-test-rasp-chart-part={severity}
            />
          ))}
        </span>
      </button>
    </AkTooltip>
  );
}

/** The chart's marks, bars, labels and the totals of each severity. */
function Chart({ chart }: Readonly<{ chart: ApiRaspThreatChart }>) {
  const top = axisTop(Math.max(...chart.buckets.map(bucketTotal)));
  const every = labelEvery(chart);

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex gap-2">
        <div
          aria-hidden
          className="flex h-52 w-10 shrink-0 flex-col items-end text-sm text-foreground-muted"
        >
          {/* The bars reach 85% of the height, which leaves a total its room. */}
          <span className="h-[15%]" />

          <span className="flex min-h-0 flex-1 flex-col items-end justify-between leading-none">
            {[top, top / 2, 0].map((mark) => (
              <span key={mark}>{formatRaspCompactCount(mark)}</span>
            ))}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex h-52 border-b border-border">
            {chart.buckets.map((bucket) => (
              <ChartBar
                key={bucket.start}
                bucket={bucket}
                top={top}
                time={describeBucket(bucket.start, chart.bucketHours).span}
                policies={policiesIn(chart, bucket.start)}
                hasTotal={chart.buckets.length <= MOST_TOTALS}
              />
            ))}
          </div>

          <div aria-hidden className="flex h-5 text-sm text-foreground-muted">
            {chart.buckets.map((bucket, at) => (
              <span
                key={bucket.start}
                className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap"
              >
                {at % every === 0 && describeBucket(bucket.start, chart.bucketHours).label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-4">
        {RASP_THREAT_SEVERITIES.map((severity) => (
          <li key={severity} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('size-2.5 rounded-xs', SEVERITY_FILL[severity])} />

            <AkTypography tag="span" variant="body2" data-test-rasp-chart-legend={severity}>
              {akMT('rasp.threats.chart.total', {
                severity: akMT(`rasp.common.severity.${severity}`),
                count: formatRaspCount(
                  chart.buckets.reduce((sum, bucket) => sum + bucket[severity], 0)
                ),
              })}
            </AkTypography>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Seven columns on the axis, at the size of the chart they stand for. */
const ChartSkeleton = () => (
  <div className="flex flex-col gap-3 p-4">
    <div className="ml-12 flex h-52 items-end justify-around border-b border-border">
      {['40%', '65%', '50%', '80%', '45%', '70%', '55%'].map((height, at) => (
        <AkSkeleton key={at} className="w-8" height={height} />
      ))}
    </div>

    <div className="h-6" />

    <AkSkeleton className="h-5 w-72" />
  </div>
);

/**
 * The detections of the range by severity, per hour of a day or per day.
 *
 * @param props.actions - Controls beside the heading, such as the range.
 */
export function DetectionsChart({ actions }: Readonly<{ actions?: ReactNode }>) {
  const { scope } = useThreatsSearch();
  const chart = useQuery(raspThreatChartOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.chart.title')}
      actions={actions}
      query={chart}
      loadingLabel={akMT('rasp.threats.chart.loading')}
      skeleton={<ChartSkeleton />}
    >
      {(data) => <Chart chart={data} />}
    </ThreatCard>
  );
}
