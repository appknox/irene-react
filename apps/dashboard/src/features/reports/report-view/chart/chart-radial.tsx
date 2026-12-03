import { useState, type FocusEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';

import { buildSlices, slicePath } from './chart-slices';
import { ANIMATIONS } from './chart-styles';
import { ChartHoverCard } from './chart-tooltip';
import { useElementWidth } from './use-element-width';
import type { ChartModel } from './chart-model';
import type { ChartSettings } from './chart-settings';

interface ChartRadialProps {
  model: ChartModel;
  settings: ChartSettings;
  /** A fixed height to fit into (the chat card's). */
  height?: number;
}

interface Hover {
  index: number;
  x: number;
  y: number;
}

/**
 * A pie or a donut: one slice per category, the largest first, the smallest
 * grouped into "Other" past Luna's `max_slices`; the share on each slice that
 * is wide enough, the total in a donut's hole, and a list beside it naming
 * every slice with its value and share. Slices take focus and show the same
 * card as the bars.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.height - A fixed height to fit into.
 */
export function ChartRadial({ model, settings, height }: Readonly<ChartRadialProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Hover | null>(null);
  const slices = buildSlices(model.pool, model.maxSlices, akMT('reportModule.view.chartOther'));
  const isDonut = model.type === 'donut';
  const size = Math.max(160, (height ?? 300) - 16);
  const radius = size / 2 - 4;
  const inner = isDonut ? radius * 0.58 : 0;
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const replayKey = `${model.type}|${slices.length}|${model.visible.map((series) => series.key).join(',')}`;

  const onHover = (event: MouseEvent<Element> | FocusEvent<Element>, index: number) => {
    const box = ref.current?.getBoundingClientRect();

    if (!box) {
      return;
    }

    if ('clientX' in event) {
      setHover({ index, x: event.clientX - box.left, y: event.clientY - box.top });

      return;
    }

    const at = event.currentTarget.getBoundingClientRect();

    setHover({ index, x: at.left - box.left + at.width / 2, y: at.top - box.top + at.height / 2 });
  };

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
            const mid = (slice.start + slice.end) / 2;
            const reach = (radius + inner) / 2;
            const isDimmed = hover !== null && hover.index !== index;

            return (
              <g
                key={slice.key}
                tabIndex={0}
                role="img"
                aria-label={`${slice.label}: ${model.fmt(slice.value)} (${Math.round(slice.share * 100)}%)`}
                className="outline-none [&:focus-visible>path]:stroke-neutral-950"
                style={{ opacity: isDimmed ? 0.4 : 1, transition: 'opacity 150ms ease-out' }}
                onMouseMove={(event) => onHover(event, index)}
                onMouseLeave={() => setHover(null)}
                onFocus={(event) => onHover(event, index)}
                onBlur={() => setHover(null)}
                data-test-chart-category={slice.label}
              >
                <path
                  key={replayKey}
                  className="rc-fade"
                  style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
                  d={slicePath(radius, inner, slice.start, slice.end)}
                  fill={slice.color}
                  stroke="#fff"
                  strokeWidth={slices.length > 1 ? 2 : 0}
                />

                {settings.values !== 'off' && slice.share >= 0.06 && (
                  <text
                    x={reach * Math.sin(mid)}
                    y={-reach * Math.cos(mid) + 4.5}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={600}
                    fill="#fff"
                    pointerEvents="none"
                  >
                    {Math.round(slice.share * 100)}%
                  </text>
                )}
              </g>
            );
          })}

          {isDonut && (
            <g pointerEvents="none">
              <text textAnchor="middle" y={-2} fontSize={22} fontWeight={700} fill="#171717">
                {model.fmt(total)}
              </text>

              <text textAnchor="middle" y={16} fontSize={13} fill="#8a8a8a">
                {akMT('reportModule.view.chartTotal')}
              </text>
            </g>
          )}
        </svg>

        <ul className="m-0 flex min-w-40 list-none flex-col gap-1.5 p-0" data-test-chart-slices>
          {slices.map((slice, index) => (
            <li
              key={slice.key}
              className="flex items-center gap-2 text-base"
              onMouseEnter={() => setHover({ index, x: size / 2, y: size / 2 })}
              onMouseLeave={() => setHover(null)}
            >
              <span className="size-2.5 shrink-0 rounded-xs" style={{ background: slice.color }} />

              <span className="max-w-48 flex-1 truncate" title={slice.label}>
                {slice.label}
              </span>

              <strong className="tabular-nums">{model.fmt(slice.value)}</strong>

              <span className="w-10 text-right text-neutral-600 tabular-nums">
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
