import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';

import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';
import type { ApiReportChartSummary } from '@irene/api/services/report';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedChartSettings,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import {
  baseChartSettings,
  resolveChartSettings,
  toSavedChartSettings,
  type ChartSettings,
} from './chart-settings';

import {
  chartTypeLabel,
  chartTypeOptions,
  initialChartType,
  VERTICAL_BARS_MAX,
} from './chart-types';

import { buildChartDataset, type ChartDataset } from './chart-dataset';
import { ChartDownloadMenu } from './chart-download-menu';
import { downloadChart } from './chart-export';
import { ChartFigures } from './chart-figure-tiles';
import { buildChartModel, isLegendShown, type ChartModel } from './chart-model';
import { ChartEmpty, ChartLegend, HiddenSeriesNote } from './chart-parts';
import { ChartSvg } from './chart-svg';
import { chartTitle } from './chart-title';
import { ChartToolbar } from './chart-toolbar';
import { CustomizePanel } from './customize-panel';

type SavedChart = ApiSavedChartSettings | null;

interface ChartAreaProps {
  dataset: ChartDataset;
  model: ChartModel;
  settings: ChartSettings;
  isCustomizeOpen: boolean;
  isEdited: boolean;
  /** Whether the report's filters could not be applied to this chart. */
  isUnfiltered: boolean;
  typeLabel: string;
  onPatch: (patch: Partial<ChartSettings>) => void;
  onReset: () => void;
  onCustomizeClose: () => void;
}

/** Each series' total over every category, for the legend and the Series tab. */
const _seriesTotals = (dataset: ChartDataset) =>
  Object.fromEntries(
    dataset.series.map((series) => [
      series.key,
      dataset.items.reduce((sum, item) => sum + (item.values[series.key] ?? 0), 0),
    ])
  );

/**
 * The chart with its hidden-series note and the footer with the legend, and
 * the Customize panel, which slides in from the right edge of the screen at
 * its full height, as the design draws it. There is no backdrop: the chart
 * stays in view and changes as the settings do.
 */
function ChartArea({
  dataset,
  model,
  settings,
  isCustomizeOpen,
  ...props
}: Readonly<ChartAreaProps>) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const totals = _seriesTotals(dataset);
  /* A pie, a donut and a heatmap have a list or a scale of their own in place of a legend. */
  const hasLegend = isLegendShown(settings, model.series.length) && !model.radial && !model.heat;

  const hiddenLabels = model.series
    .filter((series) => settings.hidden.includes(series.key))
    .map((series) => series.label);

  /* The panel covers the Customize button, so focus moves into it as it opens. */
  useEffect(() => {
    if (isCustomizeOpen) {
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [isCustomizeOpen]);

  const toggleSeries = (key: string) =>
    props.onPatch({
      hidden: settings.hidden.includes(key)
        ? settings.hidden.filter((entry) => entry !== key)
        : [...settings.hidden, key],
    });

  return (
    <>
      <div className="flex min-h-105 min-w-0 flex-col">
        <div className="flex-1 px-4 pt-3 pb-3">
          <ChartSvg model={model} settings={settings} />

          {hiddenLabels.length > 0 && (
            <HiddenSeriesNote
              labels={hiddenLabels}
              onShowAll={() => props.onPatch({ hidden: [] })}
            />
          )}
        </div>

        {(hasLegend || props.isUnfiltered) && (
          <div
            className="
              flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border
              px-4 py-2.5
            "
            data-test-chart-footer
          >
            {hasLegend && (
              <ChartLegend
                series={model.series}
                hidden={settings.hidden}
                totals={totals}
                onToggle={toggleSeries}
              />
            )}

            {props.isUnfiltered && (
              <span className="ml-auto text-sm text-neutral-700" data-test-chart-unfiltered>
                {akMT('reportModule.view.chartNotFiltered')}
              </span>
            )}
          </div>
        )}
      </div>

      {createPortal(
        <div
          inert={!isCustomizeOpen}
          className={cn(
            `
              fixed inset-y-0 right-0 z-50 w-105 max-w-full border-l border-border duration-320
              ease-[cubic-bezier(0.22,1,0.36,1)]
              motion-reduce:transition-none
            `,
            /*
              It shows at once on opening, so its close button can take focus, and hides once it
              has slid away. The shadow goes with it, or it shows at the edge while it is away.
            */
            isCustomizeOpen
              ? `
                visible translate-x-0 shadow-[-12px_0_32px_rgba(0,0,0,0.12)]
                transition-[translate,box-shadow]
              `
              : 'invisible translate-x-full transition-[translate,box-shadow,visibility]'
          )}
          /* Marks what this app renders outside its own element, which its stylesheet is confined to. */
          data-slot="customize-chart-panel"
        >
          <CustomizePanel
            ref={closeRef}
            dataset={dataset}
            model={model}
            settings={settings}
            totals={totals}
            isEdited={props.isEdited}
            typeLabel={props.typeLabel}
            onPatch={props.onPatch}
            onReset={props.onReset}
            onClose={props.onCustomizeClose}
          />
        </div>,
        document.body
      )}
    </>
  );
}

interface ChartViewProps {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
  /** The chart settings the view keeps; null while the chart is as the report drew it. */
  saved: SavedChart;
  /** The report's filters name a column this chart lacks, so it is not narrowed by them. */
  isUnfiltered?: boolean;
  onSavedChange: (next: SavedChart) => void;
  isCustomizeOpen: boolean;
  onCustomizeOpenChange: (open: boolean) => void;
  /** The report's title, for the name of a downloaded chart. */
  reportTitle?: string;
  /** For a number chart: each total one build earlier, and which direction is good. */
  previous?: ApiReportChartSummary['previous'];
  compare?: ApiReportChartSummary['compare'];
}

/**
 * The report's chart in a card of its own under the report card, as the design
 * lays out a report's charts: the chart's name, Stacked bar, Grouped bar or
 * Line on the left and Customize on the right, then the chart, drawn from the rows
 * the filters leave (a note says when they could not apply to it), and its legend. Changes are saved
 * with the view, so the report keeps them.
 *
 * @param props.chart - Luna's choice of chart.
 * @param props.rows - Every row of the report.
 * @param props.columns - The report's columns, for names.
 * @param props.saved - The chart settings the view keeps.
 * @param props.onSavedChange - Receives the settings to keep.
 * @param props.isCustomizeOpen - Whether the Customize panel is open.
 * @param props.onCustomizeOpenChange - Opens or closes it.
 * @param props.reportTitle - The report's title, for the name of a downloaded chart.
 * @param props.previous - For a number chart, each total one build earlier.
 * @param props.compare - For a number chart, what that is against and which direction is good.
 */
export function ChartView(props: Readonly<ChartViewProps>) {
  const { chart, rows, columns } = props;
  const dataset = useMemo(() => buildChartDataset(chart, rows, columns), [chart, rows, columns]);
  /* Past VERTICAL_BARS_MAX categories bars are drawn across, so upright bars are neither drawn nor offered. */
  const crowded = Boolean(dataset && !dataset.ordered && dataset.items.length > VERTICAL_BARS_MAX);
  const initial = initialChartType(chart, crowded);
  const options = chartTypeOptions(chart, crowded);
  const base = baseChartSettings(initial ?? 'stacked');
  const resolved = resolveChartSettings(base, props.saved);

  /* A saved type this chart no longer offers falls back to the one Luna chose. */
  const settings = options.some((option) => option.type === resolved.type)
    ? resolved
    : { ...resolved, type: base.type };

  const hasData = Boolean(
    dataset?.items.some((item) => Object.values(item.values).some((value) => value !== 0))
  );

  const model = dataset && initial && hasData ? buildChartModel(dataset, settings) : null;

  const { type } = settings;
  const isEdited = JSON.stringify(settings) !== JSON.stringify(base);

  const onPatch = (patch: Partial<ChartSettings>) =>
    props.onSavedChange(toSavedChartSettings(base, { ...settings, ...patch }));

  const body = () => {
    if (chart.type === 'number') {
      return (
        <div className="p-4">
          <ChartFigures
            chart={chart}
            rows={rows}
            columns={columns}
            previous={props.previous}
            compare={props.compare}
          />
        </div>
      );
    }

    if (!initial || !dataset || !model) {
      return <ChartEmpty />;
    }

    return (
      <ChartArea
        dataset={dataset}
        model={model}
        settings={settings}
        isCustomizeOpen={props.isCustomizeOpen}
        isEdited={isEdited}
        isUnfiltered={Boolean(props.isUnfiltered)}
        typeLabel={chartTypeLabel(chart, type, crowded)}
        onPatch={onPatch}
        onReset={() => props.onSavedChange(null)}
        onCustomizeClose={() => props.onCustomizeOpenChange(false)}
      />
    );
  };

  const title = chartTitle(chart, columns);
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section
      ref={sectionRef}
      aria-label={title}
      className="mt-4 rounded-sm border border-border bg-background"
      data-test-report-chart-view
    >
      <div className="flex items-center gap-4 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-base leading-5 font-bold text-foreground" title={title}>
            {title}
          </h2>

          {model && model.items.length < model.allCount && (
            <p className="m-0 mt-0.5 text-sm text-foreground-muted" data-test-chart-subtitle>
              {akMT('reportModule.view.showingOf', {
                shown: model.items.length,
                total: model.allCount,
                noun: model.noun,
              })}
            </p>
          )}
        </div>
      </div>

      {chart.type !== 'number' && initial && dataset && hasData && (
        <ChartToolbar
          type={type}
          options={options}
          typeLabel={chartTypeLabel(chart, type, crowded)}
          isCustomizeOpen={props.isCustomizeOpen}
          isEdited={isEdited}
          onTypeChange={(next) => onPatch({ type: next })}
          onCustomizeToggle={() => props.onCustomizeOpenChange(!props.isCustomizeOpen)}
          extra={
            <ChartDownloadMenu
              onDownload={(format) =>
                void downloadChart({
                  container: sectionRef.current,
                  reportTitle: props.reportTitle ?? '',
                  chartTitle: title,
                  format,
                })
              }
            />
          }
        />
      )}

      {body()}
    </section>
  );
}
