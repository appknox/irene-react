import { useState, type FocusEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';

import {
  ANIMATIONS,
  CATEGORY_TEXT,
  HEAT_STEPS,
  heatStep,
  TICK_TEXT,
} from '@/features/reports/utils/chart/chart-styles';

import { useElementWidth } from '@/features/reports/hooks/chart/use-element-width';
import { itemName } from '@/features/reports/utils/chart/chart-dataset';
import { middleEllipsis, type ChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ChartHoverCard } from './chart-tooltip';

/** The widest a row label runs before it is cut, and the room it takes. */
const LABEL_W = 132;
const HEAD_H = 40;
const LEGEND_H = 34;
const SWATCH_W = 22;

interface ChartHeatmapProps {
  model: ChartModel;
  settings: ChartSettings;
  /** A fixed height to fit into (the chat card's). */
  height?: number;
}

interface Hover {
  row: number;
  col: number;
  x: number;
  y: number;
}

/**
 * Colours a cell's value so it reads on the cell: muted on an empty cell, dark on the light steps
 * of the scale, white on the dark ones.
 *
 * @param step - The cell's step on the heat scale, or null when it holds nothing.
 * @returns The text colour.
 */
function _cellTextColor(step: number | null) {
  if (step === null) {
    return 'var(--color-foreground-muted)';
  }

  return HEAT_STEPS[step]?.dark ? 'var(--color-foreground)' : 'var(--color-white)';
}

/**
 * A heatmap: the categories across, the series down, each cell one step of a single
 * blue ramp from light to dark by its value, 2px apart with 4px corners. A zero cell is
 * blank with an en dash; the others have their value in the ink their step needs, when
 * it fits. A scale underneath runs from 0 to the largest value. Cells take focus, show
 * the tooltip, and fade the others while one is pointed at.
 *
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.height - A fixed height to fit into.
 */
export function ChartHeatmap({ model, settings, height }: Readonly<ChartHeatmapProps>) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Hover | null>(null);
  const rows = model.visible;
  const cols = model.items;
  const W = Math.max(width, 280);
  const cellW = Math.max((W - LABEL_W - 8) / Math.max(cols.length, 1), 8);
  const room = height ? height - HEAD_H - LEGEND_H : Infinity;
  const cellH = Math.max(18, Math.min(30, room / Math.max(rows.length, 1)));
  const H = HEAD_H + rows.length * cellH + LEGEND_H;
  const values = cols.flatMap((item) => rows.map((series) => item.values[series.key] ?? 0));
  const max = Math.max(0, ...values);
  const slant = cellW < 72;

  const onHover = (event: MouseEvent<Element> | FocusEvent<Element>, row: number, col: number) => {
    const box = ref.current?.getBoundingClientRect();

    if (!box) {
      return;
    }

    if ('clientX' in event) {
      setHover({ row, col, x: event.clientX - box.left, y: event.clientY - box.top });

      return;
    }

    const at = event.currentTarget.getBoundingClientRect();

    setHover({
      row,
      col,
      x: at.left - box.left + at.width / 2,
      y: at.top - box.top + at.height / 2,
    });
  };

  const hoveredRow = hover ? rows[hover.row] : undefined;
  const hoveredCol = hover ? cols[hover.col] : undefined;

  return (
    <div ref={ref} className="relative" data-test-report-chart data-test-chart-heatmap>
      <style>{ANIMATIONS}</style>

      <svg
        width={W}
        height={H}
        role="group"
        aria-label={akMT('reportModule.view.chartLabel', {
          value: model.valTitle,
          category: model.catTitle,
          series: rows.map((series) => series.label).join(', '),
        })}
        className="block select-none"
      >
        {cols.map((item, col) => {
          const x = LABEL_W + col * cellW + cellW / 2;
          const text = middleEllipsis(item.label, slant ? 14 : Math.max(Math.floor(cellW / 8), 4));

          return (
            <text
              key={`${item.label}-${item.sub}`}
              x={x}
              y={HEAD_H - 8}
              textAnchor={slant ? 'start' : 'middle'}
              transform={slant ? `rotate(-35 ${x} ${HEAD_H - 8})` : undefined}
              {...TICK_TEXT}
            >
              {text}
            </text>
          );
        })}

        {rows.map((series, row) => (
          <g key={series.key} data-test-heatmap-row={series.key}>
            <text
              x={LABEL_W - 10}
              y={HEAD_H + row * cellH + cellH / 2 + 5}
              textAnchor="end"
              {...CATEGORY_TEXT}
            >
              {middleEllipsis(series.label, 16)}
            </text>

            {cols.map((item, col) => {
              const value = item.values[series.key] ?? 0;
              const step = heatStep(value, max);
              const color = step === null ? 'var(--color-neutral-50)' : HEAT_STEPS[step]?.color;
              const x = LABEL_W + col * cellW;
              const y = HEAD_H + row * cellH;
              const isActive = hover?.row === row && hover.col === col;

              return (
                <g
                  key={`${item.label}-${item.sub}`}
                  tabIndex={0}
                  role="img"
                  aria-label={`${series.label}, ${itemName(item)}: ${model.fmt(value)}`}
                  className="outline-none [&:focus-visible>rect]:stroke-neutral-950"
                  style={{
                    opacity: hover && !isActive ? 0.55 : 1,
                    transition: 'opacity 150ms ease-out',
                  }}
                  onMouseMove={(event) => onHover(event, row, col)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={(event) => onHover(event, row, col)}
                  onBlur={() => setHover(null)}
                  data-test-heatmap-cell={`${series.key}|${item.label}`}
                  data-test-heatmap-step={step ?? 'blank'}
                >
                  <rect
                    className="rc-fade"
                    style={{ animationDelay: `${Math.min((row + col) * 18, 360)}ms` }}
                    x={x + 1}
                    y={y + 1}
                    width={Math.max(cellW - 2, 1)}
                    height={cellH - 2}
                    rx={4}
                    fill={color}
                    stroke="transparent"
                    strokeWidth={1.5}
                  />

                  {settings.values !== 'off' && cellW >= 36 && cellH >= 18 && (
                    <text
                      x={x + cellW / 2}
                      y={y + cellH / 2 + 4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={step === null ? 400 : 600}
                      fill={_cellTextColor(step)}
                      pointerEvents="none"
                    >
                      {step === null ? '–' : model.fmt(value)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}

        <g
          data-test-heatmap-key
          transform={`translate(${LABEL_W} ${HEAD_H + rows.length * cellH + 12})`}
        >
          <text x={0} y={11} textAnchor="end" dx={-8} {...TICK_TEXT}>
            {model.fmt(0)}
          </text>

          {HEAT_STEPS.map((step, at) => (
            <rect
              key={step.color}
              x={at * (SWATCH_W + 2)}
              y={3}
              width={SWATCH_W}
              height={8}
              rx={2}
              fill={step.color}
            />
          ))}

          <text x={HEAT_STEPS.length * (SWATCH_W + 2) + 6} y={11} {...TICK_TEXT}>
            {model.fmt(max)}
          </text>
        </g>
      </svg>

      {hover && hoveredRow && hoveredCol && (
        <ChartHoverCard
          x={hover.x}
          y={hover.y}
          width={W}
          title={itemName(hoveredCol)}
          rows={[
            {
              color: hoveredRow.color,
              label: hoveredRow.label,
              value: model.fmt(hoveredCol.values[hoveredRow.key] ?? 0),
            },
          ]}
        />
      )}
    </div>
  );
}
