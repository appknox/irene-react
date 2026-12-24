import { akMT, getIntl } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import {
  buildFigures,
  type Figure,
  type FigureComparison,
} from '@/features/reports/utils/chart/chart-figures';

/** The measure over its periods as a 1.5px line with a ringed dot at the latest. */
function _Sparkline({ trend, color }: Readonly<{ trend: number[]; color: string }>) {
  const width = 120;
  const height = 32;
  const low = Math.min(...trend);
  const span = Math.max(...trend) - low || 1;

  const points = trend.map((value, at) => ({
    x: (at * width) / (trend.length - 1),
    y: height - 3 - ((value - low) / span) * (height - 6),
  }));

  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`-4 0 ${width + 8} ${height}`}
      width={width}
      height={height}
      className="mt-3 block overflow-visible"
      aria-hidden
      data-test-figure-sparkline
    >
      <path
        d={points.map((point, at) => `${at ? 'L' : 'M'}${point.x},${point.y}`).join(' ')}
        fill="none"
        stroke="var(--color-neutral-500)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {last && (
        <circle
          cx={last.x}
          cy={last.y}
          r={4}
          fill={color}
          stroke="var(--color-white)"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}

const TONE_CHIP = {
  good: 'bg-success-surface text-success-text',
  bad: 'bg-danger-surface text-danger-text',
  neutral: 'bg-neutral-100 text-foreground-muted',
} as const;

const TONE_ACCENT = {
  good: 'var(--color-success)',
  bad: 'var(--color-danger)',
  neutral: 'var(--color-foreground)',
} as const;

/** Which way a measure moved since the previous period. */
type DeltaDirection = 'flat' | 'up' | 'down';

const DELTA_ICON = {
  flat: 'material-symbols:remove',
  up: 'material-symbols:arrow-upward',
  down: 'material-symbols:arrow-downward',
} as const;

/** Which way a change went: flat when nothing moved, otherwise up or down. */
const _direction = (isFlat: boolean, isUp: boolean): DeltaDirection => {
  if (isFlat) {
    return 'flat';
  }

  return isUp ? 'up' : 'down';
};

/** The change chip's accessible name: "No change", or the change read as up or down. */
const _deltaLabel = (direction: DeltaDirection, text: string) => {
  if (direction === 'flat') {
    return akMT('reportModule.view.chartNoChange');
  }

  return direction === 'up'
    ? akMT('reportModule.view.chartDeltaUp', { value: text })
    : akMT('reportModule.view.chartDeltaDown', { value: text });
};

/** The change chip: the arrow icon, the absolute change and its percentage; "No change" with a flat icon when nothing moved. */
function _Delta({ figure, label }: Readonly<{ figure: Figure; label: string }>) {
  const { delta } = figure;

  if (!delta) {
    return null;
  }

  const size = getIntl().formatNumber(Math.abs(delta.amount));
  const text = delta.percent === null ? size : `${size} (${delta.percent}%)`;
  const isFlat = delta.amount === 0;
  const direction = _direction(isFlat, delta.isUp);

  return (
    <span className="mt-2 flex flex-wrap items-center gap-2">
      <AkTooltip
        title={akMT('reportModule.view.chartPreviousBuild', {
          value: getIntl().formatNumber(delta.previous),
        })}
      >
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold',
            TONE_CHIP[delta.tone]
          )}
          aria-label={_deltaLabel(direction, text)}
          data-test-figure-delta={direction}
          data-test-figure-delta-tone={delta.tone}
        >
          <AkIcon name={DELTA_ICON[direction]} className="size-3" />

          {isFlat ? akMT('reportModule.view.chartNoChange') : text}
        </span>
      </AkTooltip>

      <span className="text-sm text-foreground-muted">{label}</span>
    </span>
  );
}

interface ChartFiguresProps extends FigureComparison {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
}

/**
 * A report that totals to single figures, such as the number of apps, shows each
 * figure as a tile of its own rather than a chart of one bar: its name in muted text,
 * its value in large semibold proportional figures and, when Luna sent the previous build
 * (or the report runs over periods), a chip with the change against it and a sparkline. The
 * chip is green when the change is in the good direction, red against it and grey when
 * neither (no good direction, or no change). Several tiles share a row in equal widths; one is a wider hero.
 *
 * @param props.chart - Luna's choice: the figures to show.
 * @param props.rows - The report's rows.
 * @param props.columns - The report's columns, for names.
 * @param props.previous - Each total one build earlier.
 * @param props.compare - What the comparison is against, and which direction is good.
 */
export function ChartFigures({
  chart,
  rows,
  columns,
  previous,
  compare,
}: Readonly<ChartFiguresProps>) {
  const figures = buildFigures(chart, rows, columns, { previous, compare });
  const isHero = figures.length === 1;
  const label = compare?.label ?? akMT('reportModule.view.chartVsPrevious');

  return (
    <div
      className={cn(
        'grid gap-4',
        isHero ? 'grid-cols-1' : 'grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]'
      )}
      data-test-report-figures
    >
      {figures.map((figure) => (
        <div
          key={figure.field}
          className="
            flex flex-col items-start rounded-lg border border-border bg-background px-4.5 py-4
          "
          data-test-figure={figure.field}
        >
          <span className="text-sm text-foreground-muted">{figure.label}</span>

          <span
            className={cn(
              'mt-1.5 leading-tight font-semibold text-foreground proportional-nums',
              isHero ? 'text-5xl' : 'text-4xl'
            )}
          >
            {figure.value}
          </span>

          <_Delta figure={figure} label={label} />

          {figure.trend.length > 1 && (
            <_Sparkline trend={figure.trend} color={TONE_ACCENT[figure.delta?.tone ?? 'neutral']} />
          )}
        </div>
      ))}
    </div>
  );
}
