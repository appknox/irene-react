import { akMT } from '@irene/translations/intl';

import { useChartHover } from '@/features/reports/hooks/chart/use-chart-hover';
import { useElementWidth } from '@/features/reports/hooks/chart/use-element-width';
import { buildSlices, slicePath } from '@/features/reports/utils/chart/chart-slices';
import { ANIMATIONS } from '@/features/reports/utils/chart/chart-styles';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';

import { ChartHoverCard } from './chart-tooltip';

interface ChartRadialProps {
  model: ChartModel;
  /** A fixed height to fit into (the chat card's). */
  height?: number;
}

/**
 * A pie or a donut: at most six parts, the largest first, the smallest grouped
 * into "Other" past Luna's `max_slices`, with 2px gaps of surface between them.
 * The ring carries no labels: a donut's hole has the total and what it counts, and a
 * list beside it names every slice with its swatch, count and share. Slices take
 * focus and show the same card as the bars.
 *
 * @param props.model - The chart model.
 * @param props.height - A fixed height to fit into.
 */
export function ChartRadial({ model, height }: Readonly<ChartRadialProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const slices = buildSlices(model.pool, model.maxSlices, akMT('reportModule.view.chartOther'));
  const isDonut = model.type === 'donut';
  const size = Math.max(140, Math.min(180, (height ?? 300) - 16));
  const radius = size / 2 - 4;
  const inner = isDonut ? radius - 26 : 0;
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const noun = model.valTitle.toLowerCase() || akMT('reportModule.view.chartTotal');
  const replayKey = `${model.type}|${slices.length}|${model.visible.map((series) => series.key).join(',')}`;

  const { hover, setHover, onHover, onLeave } = useChartHover(ref);

  const active = hover ? slices[hover.index] : undefined;

  return (
    <div ref={ref} className="relative" data-test-report-chart data-test-chart-radial={model.type}>
      <style>{ANIMATIONS}</style>

      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        <svg
          width={size}
          height={size}
          viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
          role="group"
          aria-label={akMT('reportModule.view.chartLabel', {
            value: model.valTitle,
            category: model.catTitle,
            series: model.series.map((series) => series.label).join(', '),
          })}
          className="block shrink-0 select-none"
        >
          {slices.map((slice, index) => {
            const isDimmed = hover !== null && hover.index !== index;

            return (
              <g
                key={slice.key}
                tabIndex={0}
                role="img"
                aria-label={`${slice.label}: ${model.fmt(slice.value)} (${Math.round(slice.share * 100)}%)`}
                className="outline-none [&:focus-visible>path]:stroke-neutral-950"
                style={{ opacity: isDimmed ? 0.55 : 1, transition: 'opacity 150ms ease-out' }}
                onMouseMove={(event) => onHover(event, index)}
                onMouseLeave={onLeave}
                onFocus={(event) => onHover(event, index)}
                onBlur={onLeave}
                data-test-chart-category={slice.label}
              >
                <path
                  key={replayKey}
                  className="rc-fade"
                  style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
                  d={slicePath(radius, inner, slice.start, slice.end, slices.length > 1 ? 4 : 0)}
                  fill={slice.color}
                  stroke="var(--color-white)"
                  strokeWidth={slices.length > 1 ? 2 : 0}
                />
              </g>
            );
          })}

          {isDonut && (
            <g pointerEvents="none">
              <text
                textAnchor="middle"
                y={-2}
                fontSize={26}
                fontWeight={600}
                fill="var(--color-foreground)"
              >
                {model.fmt(total)}
              </text>

              <text textAnchor="middle" y={18} fontSize={11} fill="var(--color-foreground-muted)">
                {noun}
              </text>
            </g>
          )}
        </svg>

        <ul className="m-0 min-w-56 flex-1 list-none p-0" data-test-chart-slices>
          {slices.map((slice, index) => (
            <li
              key={slice.key}
              className="
                grid grid-cols-[0.75rem_1fr_auto_2.75rem] items-center gap-2.5 border-b
                border-neutral-100 py-1.75 text-md
                last:border-b-0
              "
              onMouseEnter={() => setHover({ index, x: size / 2, y: size / 2 })}
              onMouseLeave={onLeave}
            >
              <span className="size-2.5 rounded-xs" style={{ background: slice.color }} />

              <span className="truncate text-foreground" title={slice.label}>
                {slice.label}
              </span>

              <strong className="font-semibold text-foreground tabular-nums">
                {model.fmt(slice.value)}
              </strong>

              <span className="text-right text-foreground-muted tabular-nums">
                {Math.round(slice.share * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>

      {hover && active && (
        <ChartHoverCard
          x={hover.x}
          y={hover.y}
          width={Math.max(width, 280)}
          title={active.label}
          rows={[
            {
              color: active.color,
              label: model.visible[0]?.label ?? '',
              value: model.fmt(active.value),
              share: `${Math.round(active.share * 100)}%`,
            },
          ]}
        />
      )}
    </div>
  );
}
