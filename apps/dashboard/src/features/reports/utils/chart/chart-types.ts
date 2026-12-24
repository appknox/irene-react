import { akMT } from '@irene/translations/intl';
import type { ApiReportChart } from '@irene/api/services/saved-report';

import type { ChartType } from './chart-settings';

type BackendChartType = ApiReportChart['type'];

/**
 * What the renderer draws for each type Luna can ask for. `null` is a type it
 * does not draw as a chart: a number is shown as figures.
 */
const DRAWN_AS: Record<BackendChartType, ChartType | null> = {
  number: null,
  line: 'line',
  area: 'area',
  bar: 'stacked',
  stacked_bar: 'stacked',
  horizontal_bar: 'horizontal',
  grouped_bar: 'grouped',
  pie: 'pie',
  donut: 'donut',
  heatmap: 'heatmap',
  bar_line: 'bar_line',
};

/** The most categories vertical bars are drawn for; with more, bars run across (horizontal). */
export const VERTICAL_BARS_MAX = 8;

/** The bar types drawn upright, which a crowded chart cannot be. */
const VERTICAL: ReadonlySet<ChartType> = new Set(['stacked', 'grouped']);

/**
 * The type the chart is first drawn as, from what Luna chose; null when the renderer cannot draw it.
 *
 * @param chart - Luna's choice of chart.
 * @param crowded - The chart has more categories than vertical bars hold: upright bars are drawn across.
 */
export const initialChartType = (chart: ApiReportChart, crowded = false): ChartType | null => {
  const type = DRAWN_AS[chart.type];

  return crowded && type && VERTICAL.has(type) ? 'horizontal' : type;
};

/** Whether the categories run in order (over time), which Luna says by choosing a line or an area. */
export const isOrderedChart = (chart: ApiReportChart) =>
  chart.type === 'line' || chart.type === 'area';

/** One type on offer in the chart's toolbar. */
export interface ChartTypeOption {
  type: ChartType;
  label: () => string;
}

/** The shape of a chart's data, which decides the types it can be switched between. */
interface Shape {
  ordered: boolean;
  /** Several series: a series column, or several measures. */
  split: boolean;
  hasSeries: boolean;
  measures: number;
  initial: ChartType | null;
}

const _shape = (chart: ApiReportChart, crowded: boolean): Shape => ({
  ordered: isOrderedChart(chart),
  split: Boolean(chart.series) || chart.y.length > 1,
  hasSeries: Boolean(chart.series),
  measures: chart.y.length,
  initial: initialChartType(chart, crowded),
});

/**
 * The types a chart can be switched between, in the order the toolbar lists
 * them, each with the shape of data it needs. The type Luna chose is always
 * offered, whatever the shape.
 */
const OPTIONS: Array<{
  type: ChartType;
  label: (split: boolean) => string;
  offered: (shape: Shape) => boolean;
}> = [
  {
    type: 'stacked',
    label: (split) =>
      split ? akMT('reportModule.view.chartStacked') : akMT('reportModule.view.chartBar'),
    offered: ({ ordered, split }) => !ordered || split,
  },
  {
    type: 'grouped',
    label: () => akMT('reportModule.view.chartGrouped'),
    offered: ({ split }) => split,
  },
  {
    type: 'horizontal',
    label: () => akMT('reportModule.view.chartHorizontal'),
    offered: ({ ordered }) => !ordered,
  },
  {
    type: 'line',
    label: () => akMT('reportModule.view.chartLine'),
    offered: ({ ordered }) => ordered,
  },
  {
    type: 'area',
    label: () => akMT('reportModule.view.chartArea'),
    offered: ({ ordered }) => ordered,
  },
  {
    type: 'pie',
    label: () => akMT('reportModule.view.chartPie'),
    offered: ({ ordered, split }) => !ordered && !split,
  },
  {
    type: 'donut',
    label: () => akMT('reportModule.view.chartDonut'),
    offered: ({ ordered, split }) => !ordered && !split,
  },
  {
    type: 'bar_line',
    label: () => akMT('reportModule.view.chartBarLine'),
    offered: ({ ordered, hasSeries, measures }) => !ordered && !hasSeries && measures === 2,
  },
  {
    type: 'heatmap',
    label: () => akMT('reportModule.view.chartHeatmap'),
    offered: ({ ordered, hasSeries, measures }) => !ordered && hasSeries && measures === 1,
  },
];

/**
 * The types the toolbar offers for a chart, from its shape:
 * - one measure over categories: Bar, Horizontal bar, Pie and Donut;
 * - data over time: Line and Area;
 * - several series: Stacked and Grouped bars and Horizontal bar, over time
 *   with Line and Area;
 * - two measures: also Bar and line;
 * - a series column and one measure: also Heatmap.
 *
 * A crowded chart offers no upright bars, which it would draw across anyway.
 *
 * @param chart - Luna's choice of chart.
 * @param crowded - The chart has more categories than vertical bars hold (VERTICAL_BARS_MAX).
 * @returns The types to offer, in the order the toolbar lists them.
 */
export function chartTypeOptions(chart: ApiReportChart, crowded = false): ChartTypeOption[] {
  const shape = _shape(chart, crowded);
  const drawable = OPTIONS.filter((option) => !(crowded && VERTICAL.has(option.type)));

  return drawable
    .filter((option) => option.type === shape.initial || option.offered(shape))
    .map(({ type, label }) => ({
      type,
      label: () => label(shape.split),
    }));
}

/**
 * The name of a drawn type, for the Customize panel.
 *
 * @param chart - Luna's choice of chart.
 * @param type - The type on screen.
 * @param crowded - The chart has more categories than vertical bars hold.
 * @returns Its label.
 */
export const chartTypeLabel = (chart: ApiReportChart, type: ChartType, crowded = false) =>
  chartTypeOptions(chart, crowded)
    .find((option) => option.type === type)
    ?.label() ?? '';
