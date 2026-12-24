import { akMT, getIntl } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import { ReportMessage } from '@/features/reports/components/report-view/report-message';
import type { ChartSeries } from '@/features/reports/utils/chart/chart-dataset';

interface ChartLegendProps {
  series: ChartSeries[];
  hidden: string[];
  /** Each series' total over every category. */
  totals: Record<string, number>;
  onToggle: (key: string) => void;
}

/**
 * The legend in the chart card's footer, for two series or more unless Customize
 * turns it off: one entry per series with its swatch, name and total, which hides or
 * shows the series. The last series shown cannot be hidden.
 *
 * @param props.series - Every series, named and coloured as drawn.
 * @param props.hidden - The hidden series' keys.
 * @param props.totals - Each series' total.
 * @param props.onToggle - Hides or shows a series.
 */
export function ChartLegend({ series, hidden, totals, onToggle }: Readonly<ChartLegendProps>) {
  const visibleCount = series.filter((entry) => !hidden.includes(entry.key)).length;

  return (
    <ul
      className="m-0 flex list-none flex-wrap items-center gap-x-2 gap-y-1 p-0"
      data-test-chart-legend
    >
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
                <AkButton
                  variant="text"
                  color="textPrimary"
                  aria-pressed={!isHidden}
                  disabled={isLast}
                  className={cn(
                    `
                      h-6.5 gap-1.5 px-1.5 py-0 text-sm font-normal transition-colors
                      hover:bg-neutral-50 hover:no-underline
                      focus-visible:no-underline
                      disabled:not-data-loading:text-foreground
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
                    {getIntl().formatNumber(totals[entry.key] ?? 0)}
                  </span>
                </AkButton>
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
      <AkButton
        variant="text"
        noPadding
        className="h-auto align-baseline text-base font-semibold"
        onClick={onShowAll}
      >
        {akMT('reportModule.view.showAllSeries')}
      </AkButton>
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
