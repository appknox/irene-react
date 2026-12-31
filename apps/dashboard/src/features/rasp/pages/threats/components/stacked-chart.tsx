import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { axisTop } from '@/features/rasp/pages/threats/utils';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

/** Up to this many bars there is room for a total above each. */
const MOST_TOTALS = 8;

/** One of the counts a bar is stacked from, the first at the bottom. */
export interface ChartSeries {
  id: string;
  label: string;
  fill: string;
}

/**
 * One bar: its counts by series, what it is called below the axis and in full,
 * and lines to add to its counts.
 */
export interface ChartBarData {
  id: string;
  label: string;
  span: string;
  counts: Record<string, number>;
  lines?: string[];
}

/** A count with the name of what it counts. */
const countText = (label: string, count: number) =>
  akMT('rasp.threats.chart.total', { severity: label, count: formatRaspCount(count) });

/** Puts a bar in words: its time, its total and what it is made of. */
type DescribeBar = (bar: { time: string; total: number; parts: string }) => string;

const totalOf = (series: ChartSeries[], { counts }: ChartBarData) =>
  series.reduce((sum, { id }) => sum + counts[id], 0);

/** One bar, with its counts on hover, on focus and in words. */
function ChartBar({
  series,
  bar,
  top,
  hasTotal,
  describeBar,
}: Readonly<{
  series: ChartSeries[];
  bar: ChartBarData;
  top: number;
  hasTotal: boolean;
  describeBar: DescribeBar;
}>) {
  const total = totalOf(series, bar);
  const parts = series.filter(({ id }) => bar.counts[id] > 0);

  const lines = [
    ...parts.map(({ id, label }) => countText(label, bar.counts[id])),
    ...(bar.lines ?? []),
  ];

  const label = describeBar({
    time: bar.span,
    total,
    parts: lines.length > 0 ? `. ${lines.join(', ')}` : '',
  });

  return (
    <AkTooltip
      title={
        <span className="flex flex-col">
          <strong>{bar.span}</strong>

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
          {parts.map(({ id, fill }) => (
            <span
              key={id}
              className={cn('min-h-px w-full', fill)}
              style={{ flexGrow: bar.counts[id], flexBasis: 0 }}
              data-test-rasp-chart-part={id}
            />
          ))}
        </span>
      </button>
    </AkTooltip>
  );
}

/** Props for `StackedChart`. */
interface StackedChartProps {
  series: ChartSeries[];
  bars: ChartBarData[];
  labelEvery?: number;
  describeBar: DescribeBar;
}

/**
 * Counts over time as stacked bars, with the total of each series below.
 *
 * @param props.series - What is counted, the first at the bottom of a bar.
 * @param props.bars - The bars, oldest first.
 * @param props.labelEvery - How many bars share one label below the axis.
 * @param props.describeBar - Puts a bar in words, for a screen reader.
 */
export function StackedChart({
  series,
  bars,
  labelEvery = 1,
  describeBar,
}: Readonly<StackedChartProps>) {
  const top = axisTop(Math.max(...bars.map((bar) => totalOf(series, bar))));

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
            {bars.map((bar) => (
              <ChartBar
                key={bar.id}
                series={series}
                bar={bar}
                top={top}
                hasTotal={bars.length <= MOST_TOTALS}
                describeBar={describeBar}
              />
            ))}
          </div>

          <div aria-hidden className="flex h-5 text-sm text-foreground-muted">
            {bars.map(({ id, label }, at) => (
              <span
                key={id}
                className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap"
              >
                {at % labelEvery === 0 && label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-4">
        {series.map(({ id, label, fill }) => (
          <li key={id} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('size-2.5 rounded-xs', fill)} />

            <AkTypography tag="span" variant="body2" data-test-rasp-chart-legend={id}>
              {countText(
                label,
                bars.reduce((sum, { counts }) => sum + counts[id], 0)
              )}
            </AkTypography>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Seven columns on the axis, at the size of the chart they stand for. */
export const StackedChartSkeleton = () => (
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
