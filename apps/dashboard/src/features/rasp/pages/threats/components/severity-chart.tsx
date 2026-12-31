import { RASP_THREAT_SEVERITIES, type ApiRaspThreatBucket } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { axisTop, bucketTotal, SEVERITY_FILL } from '@/features/rasp/pages/threats/utils';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

/** Up to this many bars there is room for a total above each. */
const MOST_TOTALS = 8;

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
  lines: moreLines,
  hasTotal,
}: Readonly<{
  bucket: ApiRaspThreatBucket;
  top: number;
  time: string;
  lines: string[];
  hasTotal: boolean;
}>) {
  const total = bucketTotal(bucket);
  const lines = [...countsOf(bucket), ...moreLines];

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

/** What a bar is called: below the axis, and in full, with lines to add to its counts. */
export interface SeverityChartBar {
  label: string;
  span: string;
  lines?: string[];
}

/** Props for `SeverityChart`. */
interface SeverityChartProps {
  buckets: ApiRaspThreatBucket[];
  labelEvery?: number;
  describe: (bucket: ApiRaspThreatBucket, at: number) => SeverityChartBar;
}

/**
 * Detections over time as bars stacked by severity, with the total of each.
 *
 * @param props.buckets - The bars, oldest first.
 * @param props.labelEvery - How many bars share one label below the axis.
 * @param props.describe - Names a bar.
 */
export function SeverityChart({ buckets, labelEvery = 1, describe }: Readonly<SeverityChartProps>) {
  const top = axisTop(Math.max(...buckets.map(bucketTotal)));
  const bars = buckets.map((bucket, at) => ({ bucket, ...describe(bucket, at) }));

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
            {bars.map(({ bucket, span, lines = [] }) => (
              <ChartBar
                key={bucket.start}
                bucket={bucket}
                top={top}
                time={span}
                lines={lines}
                hasTotal={buckets.length <= MOST_TOTALS}
              />
            ))}
          </div>

          <div aria-hidden className="flex h-5 text-sm text-foreground-muted">
            {bars.map(({ bucket, label }, at) => (
              <span
                key={bucket.start}
                className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap"
              >
                {at % labelEvery === 0 && label}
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
                count: formatRaspCount(buckets.reduce((sum, bucket) => sum + bucket[severity], 0)),
              })}
            </AkTypography>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Seven columns on the axis, at the size of the chart they stand for. */
export const SeverityChartSkeleton = () => (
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
