import { Fragment } from 'react';

import { smoothPath } from '@/features/reports/utils/chart/chart-curves';
import type { ChartLayout, ChartRow } from '@/features/reports/utils/chart/chart-layout';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

interface ChartLinesProps {
  rows: ChartRow[];
  model: ChartModel;
  settings: ChartSettings;
  layout: ChartLayout;
  hovered: number | null;
}

/**
 * The line chart, for data over time: one 2px line per series through each
 * period, with a dot (4px, ringed in the surface colour) at its latest period
 * and, when the labels would not collide, that latest value and the series' name
 * written beside it. Pointing at a period draws a vertical crosshair there with a
 * dot on each series. An area fills under each line with its colour at 10%
 * (20% when several areas stack). Values above every point are written only when
 * Values asks for all.
 *
 * @param props.rows - The periods' geometry.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 * @param props.hovered - The period the pointer or keyboard is on.
 */
export function ChartLines({ rows, model, settings, layout, hovered }: Readonly<ChartLinesProps>) {
  const drawn = model.visible;
  const yOf = (value: number) => layout.top + layout.plotH * (1 - model.pos(value));
  const showValues = settings.values === 'all';
  const guide = hovered === null ? null : rows[hovered];
  const isArea = model.type === 'area';

  /* Where a series' line runs at a period: its own value, or on top of the series under it for a stacked area. */
  const valueAt = (row: ChartRow, index: number) => {
    const own = (key: string) => {
      const value = row.item.values[key] ?? 0;

      return model.percent ? (value / (row.item.total || 1)) * 100 : value;
    };

    if (!model.stacked) {
      return { from: 0, to: own(drawn[index]?.key ?? '') };
    }

    const below = drawn.slice(0, index).reduce((sum, entry) => sum + own(entry.key), 0);

    return { from: below, to: below + own(drawn[index]?.key ?? '') };
  };

  const last = rows[rows.length - 1];

  return (
    <Fragment>
      {guide && (
        <line
          x1={guide.center}
          x2={guide.center}
          y1={layout.top}
          y2={layout.top + layout.plotH}
          stroke="var(--color-neutral-300)"
          pointerEvents="none"
          data-test-chart-crosshair
        />
      )}

      {drawn.map((series, index) => {
        const ends = rows.map((row) => valueAt(row, index));

        const top = smoothPath(
          rows.map((row, at) => ({ x: row.center, y: yOf(ends[at]?.to ?? 0) }))
        );

        const back = smoothPath(
          rows.map((row, at) => ({ x: row.center, y: yOf(ends[at]?.from ?? 0) })).reverse(),
          'L'
        );

        const lastY = yOf(ends[ends.length - 1]?.to ?? 0);
        const hoveredY = guide ? yOf(ends[guide.index]?.to ?? 0) : 0;

        return (
          <g key={series.key} data-test-chart-line={series.key}>
            {isArea && rows.length > 0 && (
              <path
                d={`${top} ${back} Z`}
                fill={series.color}
                fillOpacity={model.stacked ? 0.2 : 0.1}
                data-test-chart-area={series.key}
              />
            )}

            <path
              d={top}
              fill="none"
              stroke={series.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {showValues &&
              rows.map((row, at) => (
                <text
                  key={row.index}
                  x={row.center}
                  y={yOf(ends[at]?.to ?? 0) - 10}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="var(--color-foreground)"
                >
                  {model.fmt(row.item.values[series.key] ?? 0)}
                </text>
              ))}

            {last && (
              <circle
                cx={last.center}
                cy={lastY}
                r={4}
                fill={series.color}
                stroke="var(--color-white)"
                strokeWidth={2}
              />
            )}

            {last && layout.endLabels && (
              <text x={last.center + 10} y={lastY + 4} fontSize={12} data-test-chart-end-label>
                <tspan fontWeight={600} fill="var(--color-foreground)">
                  {model.fmt(last.item.values[series.key] ?? 0)}
                </tspan>

                <tspan dx={6} fill="var(--color-foreground-muted)">
                  {series.label}
                </tspan>
              </text>
            )}

            {guide && (
              <circle
                cx={guide.center}
                cy={hoveredY}
                r={4.5}
                fill={series.color}
                stroke="var(--color-white)"
                strokeWidth={2}
                pointerEvents="none"
                data-test-chart-hover-dot={series.key}
              />
            )}
          </g>
        );
      })}
    </Fragment>
  );
}
