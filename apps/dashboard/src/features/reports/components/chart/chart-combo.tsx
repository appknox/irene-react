import { akMT } from '@irene/translations/intl';

import {
  barPath,
  categoryLabelsHeight,
  type ChartRow,
} from '@/features/reports/utils/chart/chart-layout';

import {
  ANIMATIONS,
  CATEGORY_CHAR_WIDTH,
  CATEGORY_TEXT,
  TICK_TEXT,
} from '@/features/reports/utils/chart/chart-styles';

import { useChartHover } from '@/features/reports/hooks/chart/use-chart-hover';
import { useElementWidth } from '@/features/reports/hooks/chart/use-element-width';
import { smoothPath } from '@/features/reports/utils/chart/chart-curves';
import { itemSummary, type ChartSeries } from '@/features/reports/utils/chart/chart-dataset';
import { middleEllipsis, type ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ChartTooltip } from './chart-tooltip';

const LEFT = 48;
const RIGHT = 18;
const TITLE_GAP = 22;
const PANEL_GAP = 34;

interface ChartComboProps {
  model: ChartModel;
  settings: ChartSettings;
  /** A fixed height to fit into (the chat card's). */
  height?: number;
}

interface Panel {
  top: number;
  height: number;
  series: ChartSeries;
  ticks: number[];
  pos: (value: number) => number;
}

/** The two panels' places: the bars on top, the line below, or the one that is shown taking the room. */
const _panels = (model: ChartModel, top: number, room: number): Panel[] => {
  const bar = model.comboBar;
  const line = model.comboLine;
  const both = Boolean(bar && line);
  const barHeight = both ? Math.round(room * 0.58) : room;
  const lineTop = bar ? top + barHeight + PANEL_GAP : top;
  const lineHeight = both ? room - barHeight : room;

  return [
    ...(bar ? [{ top, height: barHeight, series: bar, ticks: model.ticks, pos: model.pos }] : []),
    ...(line && model.lineScale
      ? [
          {
            top: lineTop,
            height: lineHeight,
            series: line,
            ticks: model.lineScale.ticks,
            pos: model.lineScale.pos,
          },
        ]
      : []),
  ];
};

/**
 * A bar-and-line chart as two panels that share the category axis: the columns of
 * the first measure on top, the line of the second below, each with its own title
 * and value axis, never two value axes on one plot. Pointing at a period fades the
 * other columns, draws a crosshair through the line panel and opens the tooltip with both measures.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.height - A fixed height to fit into.
 */
export function ChartCombo({ model, settings, height }: Readonly<ChartComboProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const { hover, onHover, onLeave } = useChartHover(ref);
  const W = Math.max(width, 280);
  const labelsH = categoryLabelsHeight(model, settings);
  const titleH = model.catTitle ? 22 : 0;
  const H = height ?? 380;
  const top = TITLE_GAP + 4;
  const count = Math.max(model.items.length, 1);
  const plotW = W - LEFT - RIGHT;
  const band = plotW / count;
  const room = H - top - labelsH - titleH - 4 - (model.comboBar && model.comboLine ? PANEL_GAP : 0);
  const panels = _panels(model, top, Math.max(room, 40));
  const bottom = Math.max(...panels.map((panel) => panel.top + panel.height), top);
  const barWidth = Math.min(band * 0.5, 28);
  const hovered = hover ? model.items[hover.index] : undefined;
  const labelEvery = Math.max(1, Math.ceil(64 / Math.max(band, 1)));

  const rows: ChartRow[] = model.items.map((item, index) => ({
    item,
    index,
    label: itemSummary(item, model.visible),
    center: LEFT + band * (index + 0.5),
    parts: [],
    end: null,
  }));

  const hoveredRow = hover ? rows[hover.index] : undefined;

  return (
    <div ref={ref} className="relative" data-test-report-chart data-test-chart-combo>
      <style>{ANIMATIONS}</style>

      <svg
        width={W}
        height={bottom + labelsH + titleH + 4}
        role="group"
        aria-label={akMT('reportModule.view.chartLabel', {
          value: model.valTitle,
          category: model.catTitle,
          series: model.series.map((series) => series.label).join(', '),
        })}
        className="block select-none"
      >
        {panels.map((panel, at) => {
          const yOf = (value: number) => panel.top + panel.height * (1 - panel.pos(value));
          const isBar = panel.series === model.comboBar;

          return (
            <g key={panel.series.key} data-test-chart-panel={isBar ? 'bars' : 'line'}>
              <text
                x={0}
                y={panel.top - (at === 0 ? 12 : 14)}
                fontSize={12}
                fontWeight={600}
                fill="var(--color-foreground)"
              >
                {panel.series.label}
              </text>

              {(panel.height < 64 ? [0, ...panel.ticks.slice(-1)] : panel.ticks).map((tick) => (
                <g key={tick}>
                  {settings.grid && (
                    <line
                      x1={LEFT}
                      x2={LEFT + plotW}
                      y1={yOf(tick)}
                      y2={yOf(tick)}
                      stroke={tick === 0 ? 'var(--color-neutral-200)' : 'var(--color-neutral-100)'}
                    />
                  )}

                  {settings.showYLabels && (
                    <text x={LEFT - 10} y={yOf(tick) + 4} textAnchor="end" {...TICK_TEXT}>
                      {model.fmtAxis(tick)}
                    </text>
                  )}
                </g>
              ))}

              {isBar &&
                model.items.map((item, index) => {
                  const value = item.values[panel.series.key] ?? 0;
                  const center = LEFT + band * (index + 0.5);
                  const y = yOf(value);
                  const isDimmed = hover !== null && hover.index !== index;

                  return (
                    <g
                      key={index}
                      style={{ opacity: isDimmed ? 0.55 : 1, transition: 'opacity 150ms ease-out' }}
                    >
                      <path
                        className="rc-v"
                        d={barPath(
                          { x: center - barWidth / 2, y, w: barWidth, h: yOf(0) - y },
                          false
                        )}
                        fill={panel.series.color}
                      />

                      {settings.values !== 'off' && band >= 28 && (
                        <text
                          x={center}
                          y={y - 6}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight={600}
                          fill="var(--color-foreground)"
                          pointerEvents="none"
                        >
                          {model.fmt(value)}
                        </text>
                      )}
                    </g>
                  );
                })}

              {!isBar && (
                <_Line
                  panel={panel}
                  rows={rows}
                  model={model}
                  settings={settings}
                  hovered={hover?.index ?? null}
                />
              )}
            </g>
          );
        })}

        {hoveredRow && (
          <line
            x1={hoveredRow.center}
            x2={hoveredRow.center}
            y1={top}
            y2={bottom}
            stroke="var(--color-neutral-300)"
            pointerEvents="none"
            data-test-chart-crosshair
          />
        )}

        {rows.map((row) => (
          <g
            key={row.index}
            tabIndex={0}
            role="img"
            aria-label={row.label}
            className="outline-none [&:focus-visible>rect]:stroke-neutral-950"
            onFocus={(event) => onHover(event, row.index)}
            onBlur={onLeave}
            data-test-chart-category={row.item.label}
          >
            <rect
              x={LEFT + band * row.index}
              y={top}
              width={band}
              height={Math.max(bottom - top, 0)}
              rx={6}
              fill="transparent"
              stroke="transparent"
              strokeWidth={1.5}
              onMouseMove={(event) => onHover(event, row.index)}
              onMouseLeave={onLeave}
            />

            {settings.showXLabels && row.index % labelEvery === 0 && (
              <text
                x={row.center}
                y={bottom + 20}
                textAnchor="middle"
                {...CATEGORY_TEXT}
                pointerEvents="none"
              >
                {middleEllipsis(
                  row.item.label,
                  Math.max(5, Math.floor((band - 12) / CATEGORY_CHAR_WIDTH))
                )}

                {row.item.sub && (
                  <tspan x={row.center} dy={18} fill="var(--color-foreground-muted)">
                    {row.item.sub}
                  </tspan>
                )}
              </text>
            )}
          </g>
        ))}

        {model.catTitle && (
          <text
            x={LEFT + plotW / 2}
            y={bottom + labelsH + titleH - 2}
            textAnchor="middle"
            fontSize={14}
            fontWeight={600}
            fill="var(--color-foreground-muted)"
          >
            {model.catTitle}
          </text>
        )}
      </svg>

      {hover && hovered && hoveredRow && (
        <ChartTooltip hover={hover} row={hoveredRow} model={model} width={W} />
      )}
    </div>
  );
}

interface LineProps {
  panel: Panel;
  rows: ChartRow[];
  model: ChartModel;
  settings: ChartSettings;
  hovered: number | null;
}

/** The line panel's 2px line, its latest value above a ringed end dot, and nothing else until the pointer comes. */
function _Line({ panel, rows, model, settings, hovered }: Readonly<LineProps>) {
  const yOf = (value: number) => panel.top + panel.height * (1 - panel.pos(value));
  const key = panel.series.key;
  const points = rows.map((row) => ({ x: row.center, y: yOf(row.item.values[key] ?? 0) }));
  const last = points[points.length - 1];
  const lastRow = rows[rows.length - 1];

  return (
    <g data-test-chart-line={key}>
      <path
        d={smoothPath(points)}
        fill="none"
        stroke={panel.series.color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {last && (
        <circle
          cx={last.x}
          cy={last.y}
          r={4}
          fill={panel.series.color}
          stroke="var(--color-white)"
          strokeWidth={2}
        />
      )}

      {hovered !== null && points[hovered] && (
        <circle
          cx={points[hovered].x}
          cy={points[hovered].y}
          r={4.5}
          fill={panel.series.color}
          stroke="var(--color-white)"
          strokeWidth={2}
          pointerEvents="none"
          data-test-chart-hover-dot={key}
        />
      )}

      {last && lastRow && settings.values !== 'off' && (
        <text
          x={last.x - 8}
          y={last.y - 9}
          textAnchor="end"
          fontSize={12}
          fontWeight={600}
          fill="var(--color-foreground)"
        >
          {model.fmt(lastRow.item.values[key] ?? 0)}
        </text>
      )}
    </g>
  );
}
