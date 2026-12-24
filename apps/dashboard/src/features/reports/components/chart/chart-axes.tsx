import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';

import { TICK_TEXT } from '@/features/reports/utils/chart/chart-styles';
import type { ChartLayout } from '@/features/reports/utils/chart/chart-layout';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

const TITLE_TEXT = { fontSize: 14, fontWeight: 600, fill: 'var(--color-neutral-700)' } as const;

const GRID_STROKE = 'var(--color-neutral-100)';
const AXIS_STROKE = 'var(--color-neutral-200)';

interface ChartAxesProps {
  model: ChartModel;
  settings: ChartSettings;
  layout: ChartLayout;
}

/**
 * The value ticks with their hairline gridlines, the axis lines and the goal
 * line, drawn under the bars. A ranking has no value axis: every bar says its value.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 */
export function ChartGrid({ model, settings, layout }: Readonly<ChartAxesProps>) {
  const xOf = (value: number) => layout.left + model.pos(value) * layout.plotW;
  const yOf = (value: number) => layout.top + layout.plotH * (1 - model.pos(value));
  const plotBottom = model.horizontal ? layout.H - layout.bottom : layout.top + layout.plotH;

  return (
    <Fragment>
      {!model.ranking &&
        model.ticks.map((tick) =>
          model.horizontal ? (
            <g key={tick}>
              {settings.grid && (
                <line
                  x1={xOf(tick)}
                  x2={xOf(tick)}
                  y1={layout.top}
                  y2={plotBottom}
                  stroke={GRID_STROKE}
                />
              )}

              {settings.showYLabels && (
                <text
                  x={xOf(tick)}
                  y={layout.H - layout.bottom + 20}
                  textAnchor="middle"
                  {...TICK_TEXT}
                >
                  {model.fmtAxis(tick)}
                </text>
              )}
            </g>
          ) : (
            <g key={tick}>
              {settings.grid && (
                <line
                  x1={layout.left}
                  x2={layout.left + layout.plotW}
                  y1={yOf(tick)}
                  y2={yOf(tick)}
                  stroke={GRID_STROKE}
                />
              )}

              {settings.showYAxis && settings.showYLabels && (
                <text x={layout.left - 10} y={yOf(tick) + 4} textAnchor="end" {...TICK_TEXT}>
                  {model.fmtAxis(tick)}
                </text>
              )}
            </g>
          )
        )}

      {model.horizontal ? (
        settings.showXAxis &&
        !model.ranking && (
          <line
            x1={layout.left}
            x2={layout.left}
            y1={layout.top}
            y2={plotBottom}
            stroke={AXIS_STROKE}
          />
        )
      ) : (
        <Fragment>
          {settings.showYAxis && (
            <line
              x1={layout.left}
              x2={layout.left}
              y1={layout.top}
              y2={plotBottom}
              stroke={AXIS_STROKE}
            />
          )}

          {settings.showXAxis && (
            <line
              x1={layout.left}
              x2={layout.left + layout.plotW}
              y1={plotBottom}
              y2={plotBottom}
              stroke={AXIS_STROKE}
            />
          )}
        </Fragment>
      )}

      {model.goal > 0 &&
        (model.horizontal ? (
          <g>
            <line
              x1={xOf(model.goal)}
              x2={xOf(model.goal)}
              y1={layout.top - 6}
              y2={plotBottom}
              stroke="var(--color-foreground)"
              strokeDasharray="5 4"
            />

            <text
              x={xOf(model.goal)}
              y={layout.top - 12}
              textAnchor="middle"
              {...TICK_TEXT}
              fill="var(--color-foreground)"
            >
              {akMT('reportModule.view.chartGoal', { value: model.fmt(model.goal) })}
            </text>
          </g>
        ) : (
          <g>
            <line
              x1={layout.left}
              x2={layout.left + layout.plotW}
              y1={yOf(model.goal)}
              y2={yOf(model.goal)}
              stroke="var(--color-foreground)"
              strokeDasharray="5 4"
            />

            <text
              x={layout.left + layout.plotW}
              y={yOf(model.goal) - 6}
              textAnchor="end"
              {...TICK_TEXT}
              fill="var(--color-foreground)"
            >
              {akMT('reportModule.view.chartGoal', { value: model.fmt(model.goal) })}
            </text>
          </g>
        ))}
    </Fragment>
  );
}

/**
 * The axis titles: the value title under a lying chart, or turned up the left
 * side of a standing one with the category title under it.
 *
 * @param props.model - The chart model.
 * @param props.layout - The plot area.
 */
export function ChartTitles({ model, layout }: Readonly<Omit<ChartAxesProps, 'settings'>>) {
  return (
    <Fragment>
      {model.valTitle &&
        !model.ranking &&
        (model.horizontal ? (
          <text
            x={layout.left + layout.plotW / 2}
            y={layout.H - 8}
            textAnchor="middle"
            {...TITLE_TEXT}
          >
            {model.valTitle}
          </text>
        ) : (
          <text
            transform={`translate(14 ${layout.top + layout.plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            {...TITLE_TEXT}
          >
            {model.valTitle}
          </text>
        ))}

      {!model.horizontal && model.catTitle && (
        <text
          x={layout.left + layout.plotW / 2}
          y={layout.H - 6}
          textAnchor="middle"
          {...TITLE_TEXT}
        >
          {model.catTitle}
        </text>
      )}
    </Fragment>
  );
}
