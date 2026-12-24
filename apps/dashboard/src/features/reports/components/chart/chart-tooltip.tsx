import { akMT } from '@irene/translations/intl';
import type { ChartRow } from '@/features/reports/utils/chart/chart-layout';
import type { ChartModel } from '@/features/reports/utils/chart/chart-model';

import type { ChartHover } from './chart-category';

interface ChartTooltipProps {
  hover: ChartHover;
  row: ChartRow;
  model: ChartModel;
  width: number;
}

/**
 * The dark card beside the pointer: the category, each shown series with its
 * value (and its share of the bar when stacked, zeros included) and the
 * total. It stays inside the chart's width.
 *
 * @param props.hover - Where the pointer is.
 * @param props.row - The category it is on.
 * @param props.model - The chart model.
 * @param props.width - The chart's width.
 */
export function ChartTooltip({ hover, row, model, width }: Readonly<ChartTooltipProps>) {
  const { item } = row;
  const total = item.total || 1;

  return (
    <div
      role="tooltip"
      className="
        pointer-events-none absolute z-30 w-57 rounded-md bg-neutral-900 px-3 py-2.5 text-sm
        text-white shadow-23
      "
      style={{
        left: Math.min(Math.max(hover.x + 16, 0), width - 224),
        top: Math.max(hover.y - 20, 0),
      }}
      data-test-chart-tooltip
    >
      <p className="m-0 font-semibold">{item.label}</p>

      {item.sub && <p className="m-0 text-neutral-300">{item.sub}</p>}

      <ul className="m-0 mt-1.5 flex list-none flex-col gap-0.75 p-0">
        {model.visible.map((series) => {
          const value = item.values[series.key] ?? 0;

          return (
            <li key={series.key} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-xs" style={{ background: series.color }} />

              <span className="flex-1 text-neutral-300">{series.label}</span>

              <strong className="font-semibold">{model.fmt(value)}</strong>

              {model.stacked && (
                <span className="w-9.5 text-right text-neutral-300">
                  {Math.round((value / total) * 100)}%
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {model.stacked && (
        <p className="m-0 mt-1.5 flex justify-between border-t border-neutral-700 pt-1.25">
          <span className="text-neutral-300">{akMT('reportModule.view.chartTotal')}</span>

          <strong className="font-semibold">{model.fmt(item.total)}</strong>
        </p>
      )}
    </div>
  );
}

interface ChartHoverCardProps {
  x: number;
  y: number;
  width: number;
  title: string;
  rows: Array<{ color: string; label: string; value: string; share?: string }>;
}

/**
 * The same dark card for a slice or a heatmap cell: its name, then each
 * line with its colour, value and, for a slice, its share.
 *
 * @param props.x - The pointer's place inside the chart.
 * @param props.y - The pointer's place inside the chart.
 * @param props.width - The chart's width, which the card stays inside.
 * @param props.title - What the pointer is on.
 * @param props.rows - The lines under it.
 */
export function ChartHoverCard({ x, y, width, title, rows }: Readonly<ChartHoverCardProps>) {
  return (
    <div
      role="tooltip"
      className="
        pointer-events-none absolute z-30 w-57 rounded-md bg-neutral-900 px-3 py-2.5 text-sm
        text-white shadow-23
      "
      style={{
        left: Math.min(Math.max(x + 16, 0), Math.max(width - 224, 0)),
        top: Math.max(y - 20, 0),
      }}
      data-test-chart-tooltip
    >
      <p className="m-0 font-semibold">{title}</p>

      <ul className="m-0 mt-1.5 flex list-none flex-col gap-0.75 p-0">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-xs" style={{ background: row.color }} />

            <span className="flex-1 text-neutral-300">{row.label}</span>

            <strong className="font-semibold">{row.value}</strong>

            {row.share && <span className="w-9.5 text-right text-neutral-300">{row.share}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
