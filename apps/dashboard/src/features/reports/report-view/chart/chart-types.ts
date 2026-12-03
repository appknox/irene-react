import { akMT } from '@irene/translations/intl';
import type { ApiReportChart } from '@irene/api/services/saved-report';

import type { ChartType } from './chart-settings';

type BackendChartType = ApiReportChart['type'];

/**
 * What the renderer draws for each type Luna can ask for. `null` is a type it
 * cannot draw and has no sensible stand-in for; `exact: false` is a stand-in.
 *
 * - area: drawn as a line, without the fill.
 * - horizontal_bar: drawn as bars, which lie down by themselves when there are many categories.
 * - pie, donut: drawn as one bar per slice; `max_slices` and the "Other" slice are not applied.
 * - bar_line: both measures drawn as bars; the second is not a line.
 * - heatmap: not drawn.
 * - number: drawn as figures, not as a chart.
 */
const DRAWN_AS: Record<BackendChartType, { type: ChartType | null; exact: boolean }> = {
  number: { type: null, exact: true },
  line: { type: 'line', exact: true },
  area: { type: 'line', exact: false },
  bar: { type: 'stacked', exact: true },
  stacked_bar: { type: 'stacked', exact: true },
  horizontal_bar: { type: 'stacked', exact: false },
  grouped_bar: { type: 'grouped', exact: true },
  pie: { type: 'stacked', exact: false },
  donut: { type: 'stacked', exact: false },
  heatmap: { type: null, exact: true },
  bar_line: { type: 'stacked', exact: false },
};

/** The type the chart is first drawn as, from what Luna chose; null when the renderer cannot draw it. */
export const initialChartType = (chart: ApiReportChart): ChartType | null =>
  DRAWN_AS[chart.type].type;

/** Whether the categories run in order (over time), which Luna says by choosing a line or an area. */
export const isOrderedChart = (chart: ApiReportChart) =>
  chart.type === 'line' || chart.type === 'area';

/** One type on offer in the chart's toolbar. */
export interface ChartTypeOption {
  type: ChartType;
  label: () => string;
}

/** The types a chart can be switched between, each with the shape of data it needs. */
const OPTIONS: Array<{
  type: ChartType;
  label: (split: boolean) => string;
  offered: (chart: ApiReportChart, split: boolean) => boolean;
}> = [
  {
    type: 'stacked',
    label: (split) =>
      split ? akMT('reportModule.view.chartStacked') : akMT('reportModule.view.chartBar'),
    offered: () => true,
  },
  {
    type: 'grouped',
    label: () => akMT('reportModule.view.chartGrouped'),
    offered: (_chart, split) => split,
  },
  {
    type: 'line',
    label: () => akMT('reportModule.view.chartLine'),
    offered: (chart) => isOrderedChart(chart),
  },
];

/**
 * The types the toolbar offers for a chart, from its shape: stacked and
 * grouped bars when the data splits into several series (a series column, or
 * several measures), a single bar type when it does not, and a line only for
 * data over time.
 *
 * @param chart - Luna's choice of chart.
 * @returns The types to offer, in the order the toolbar lists them.
 */
export function chartTypeOptions(chart: ApiReportChart): ChartTypeOption[] {
  const split = Boolean(chart.series) || chart.y.length > 1;

  return OPTIONS.filter((option) => option.offered(chart, split)).map(({ type, label }) => ({
    type,
    label: () => label(split),
  }));
}

/**
 * The name of a drawn type, for the Customize panel.
 *
 * @param chart - Luna's choice of chart.
 * @param type - The type on screen.
 * @returns Its label.
 */
export const chartTypeLabel = (chart: ApiReportChart, type: ChartType) =>
  chartTypeOptions(chart)
    .find((option) => option.type === type)
    ?.label() ?? '';
