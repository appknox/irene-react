import { useState, type FocusEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';

import { middleEllipsis, type ChartModel } from './chart-model';
import { ANIMATIONS, CATEGORY_TEXT, heatShade, TICK_TEXT } from './chart-styles';
import { ChartHoverCard } from './chart-tooltip';
import { useElementWidth } from './use-element-width';
import type { ChartSettings } from './chart-settings';

/** The widest a row label runs before it is cut, and the room it takes. */
const LABEL_W = 132;
const HEAD_H = 40;
const LEGEND_H = 34;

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
 * A heatmap: the categories across, the series down, each cell shaded from
 * light to dark by its value on one colour (the product's primary), with the
 * value written in it when it fits, and a gradient key with the smallest and
 * largest value underneath. Cells take focus and show the tooltip.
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
  const cellH = Math.max(18, Math.min(36, room / Math.max(rows.length, 1)));
  const H = HEAD_H + rows.length * cellH + LEGEND_H;
  const values = cols.flatMap((item) => rows.map((series) => item.values[series.key] ?? 0));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const slant = cellW < 72;
  const gradientId = `heat-${model.visible.map((series) => series.key).join('').length}-${cols.length}`;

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
        <defs>
          <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-primary)" stopOpacity={0.1} />

            <stop offset="1" stopColor="var(--color-primary)" stopOpacity={1} />
          </linearGradient>
        </defs>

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
              const shade = heatShade(value, min, max);
              const x = LABEL_W + col * cellW;
              const y = HEAD_H + row * cellH;
              const isActive = hover?.row === row && hover.col === col;

              return (
                <g
                  key={`${item.label}-${item.sub}`}
                  tabIndex={0}
                  role="img"
                  aria-label={`${series.label}, ${item.label}${item.sub ? ` ${item.sub}` : ''}: ${model.fmt(value)}`}
                  className="outline-none [&:focus-visible>rect]:stroke-neutral-950"
                  onMouseMove={(event) => onHover(event, row, col)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={(event) => onHover(event, row, col)}
                  onBlur={() => setHover(null)}
                  data-test-heatmap-cell={`${series.key}|${item.label}`}
                >
                  <rect
                    className="rc-fade"
                    style={{ animationDelay: `${Math.min((row + col) * 18, 360)}ms` }}
                    x={x + 1}
                    y={y + 1}
                    width={Math.max(cellW - 2, 1)}
                    height={cellH - 2}
                    rx={3}
                    fill="var(--color-primary)"
                    fillOpacity={0.1 + 0.9 * shade}
                    stroke={isActive ? '#171717' : 'transparent'}
                    strokeWidth={1.5}
                  />

                  {settings.values !== 'off' && cellW >= 36 && cellH >= 18 && (
                    <text
                      x={x + cellW / 2}
                      y={y + cellH / 2 + 4.5}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={600}
                      fill={shade > 0.55 ? '#fff' : '#171717'}
                      pointerEvents="none"
                    >
                      {model.fmt(value)}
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
            {model.fmt(min)}
          </text>

          <rect
            width={Math.min(160, W - LABEL_W - 60)}
            height={10}
            y={3}
            rx={3}
            fill={`url(#${gradientId})`}
          />

          <text x={Math.min(160, W - LABEL_W - 60) + 8} y={11} {...TICK_TEXT}>
            {model.fmt(max)}
          </text>
        </g>
      </svg>

      {hover && hoveredRow && hoveredCol && (
        <ChartHoverCard
          x={hover.x}
          y={hover.y}
          width={W}
          title={`${hoveredCol.label}${hoveredCol.sub ? ` ${hoveredCol.sub}` : ''}`}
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
