import { akMT } from '@irene/translations/intl';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { ReportMessage } from '@/features/reports/report-view/report-message';
import { formatCellValue } from '@/features/reports/utils';

import type { ChartSeries } from './chart-dataset';

interface ChartLegendProps {
  series: ChartSeries[];
  hidden: string[];
  /** Each series' total over every category. */
  totals: Record<string, number>;
  onToggle: (key: string) => void;
}

/**
 * The legend in the chart card's footer, when Customize turns it on: one chip
 * per series with its colour and total, which hides or shows the series. The last
 * series shown cannot be hidden.
 *
 * @param props.series - Every series, named and coloured as drawn.
 * @param props.hidden - The hidden series' keys.
 * @param props.totals - Each series' total.
 * @param props.onToggle - Hides or shows a series.
 */
export function ChartLegend({ series, hidden, totals, onToggle }: Readonly<ChartLegendProps>) {
  const visibleCount = series.filter((entry) => !hidden.includes(entry.key)).length;

  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-2 p-0" data-test-chart-legend>
      {series.map((entry) => {
        const isHidden = hidden.includes(entry.key);
        const isLast = !isHidden && visibleCount === 1;

        return (
          <li key={entry.key}>
            <AkTooltip
              title={akMT('reportModule.view.oneSeriesStays')}
              disabled={!isLast}
              side="bottom"
            >
              <span className="inline-flex">
                <button
                  type="button"
                  aria-pressed={!isHidden}
                  disabled={isLast}
                  className={cn(
                    `
                      flex h-6.5 cursor-pointer items-center gap-1.5 rounded-full border
                      border-border bg-background pr-2.5 pl-2 text-sm whitespace-nowrap
                      transition-colors
                      hover:bg-neutral-50
                      focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                      disabled:cursor-not-allowed
                    `,
                    isHidden ? 'text-neutral-600' : 'text-foreground'
                  )}
                  onClick={() => onToggle(entry.key)}
                  data-test-chart-legend-item={entry.key}
                >
                  <span
                    className="size-2.5 shrink-0 rounded-xs border-[1.5px]"
                    style={{
                      borderColor: entry.color,
                      background: isHidden ? 'transparent' : entry.color,
                    }}
                  />

                  <span className={cn(isHidden && 'line-through')}>{entry.label}</span>

                  <span className="text-foreground-muted tabular-nums">
                    {(totals[entry.key] ?? 0).toLocaleString()}
                  </span>
                </button>
              </span>
            </AkTooltip>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The line under the chart naming the hidden series, with Show all series.
 *
 * @param props.labels - The hidden series' names.
 * @param props.onShowAll - Shows every series again.
 */
export function HiddenSeriesNote({
  labels,
  onShowAll,
}: Readonly<{ labels: string[]; onShowAll: () => void }>) {
  return (
    <p className="m-0 mt-2 text-base text-neutral-600" data-test-chart-hidden-note>
      {akMT('reportModule.view.seriesHidden', { names: labels.join(', ') })}{' '}
      <button
        type="button"
        className="
          cursor-pointer font-semibold text-primary
          hover:underline
          focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
        "
        onClick={onShowAll}
      >
        {akMT('reportModule.view.showAllSeries')}
      </button>
    </p>
  );
}

/** In place of the chart when there is nothing to draw; the table is unaffected. */
export function ChartEmpty() {
  return (
    <ReportMessage
      kind="empty"
      size="inline"
      title={akMT('reportModule.view.chartEmptyTitle')}
      body={akMT('reportModule.view.chartEmptyBody')}
      testId="data-test-chart-empty"
    />
  );
}

interface ChartFiguresProps {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
}

/**
 * A report that totals to single figures, such as the number of apps, shows
 * each figure on its own rather than a chart of one bar.
 *
 * @param props.chart - Luna's choice: the figures to show.
 * @param props.rows - The report's rows; the figures are in the first.
 * @param props.columns - The report's columns, for names.
 */
export function ChartFigures({ chart, rows, columns }: Readonly<ChartFiguresProps>) {
  const labelOf = new Map(columns.map((column) => [column.field, column.label]));

  return (
    <div className="flex flex-wrap gap-4" data-test-report-figures>
      {chart.y.map((field) => (
        <div
          key={field}
          className="flex min-w-40 flex-col gap-1 rounded-sm border border-neutral-200 p-4"
        >
          <span className="text-base text-neutral-600">{labelOf.get(field) ?? field}</span>

          <span className="text-2xl font-bold text-foreground tabular-nums">
            {formatCellValue(rows[0]?.[field])}
          </span>
        </div>
      ))}
    </div>
  );
}
