import { useMemo } from 'react';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { buildChartDataset } from '@/features/reports/report-view/chart/chart-dataset';
import { buildChartModel } from '@/features/reports/report-view/chart/chart-model';
import { ChartEmpty, ChartFigures } from '@/features/reports/report-view/chart/chart-parts';
import { baseChartSettings } from '@/features/reports/report-view/chart/chart-settings';
import { ChartSvg } from '@/features/reports/report-view/chart/chart-svg';
import { initialChartType } from '@/features/reports/report-view/chart/chart-types';

/** Tall enough for the axes, labels and bars, short enough for a chat card. */
export const CARD_CHART_HEIGHT = 250;

interface CardChartProps {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
}

/**
 * A report's chart as the chat card shows it: drawn in the type Luna chose, with
 * no toolbar, type picker, legend or Customize panel; the report page has those.
 *
 * @param props.chart - Luna's choice of chart.
 * @param props.rows - The rows the chart draws.
 * @param props.columns - The report's columns, for names.
 */
export function CardChart({ chart, rows, columns }: Readonly<CardChartProps>) {
  const dataset = useMemo(() => buildChartDataset(chart, rows, columns), [chart, rows, columns]);

  if (chart.type === 'number') {
    return <ChartFigures chart={chart} rows={rows} columns={columns} />;
  }

  const type = initialChartType(chart);

  if (!type || !dataset || dataset.items.length === 0) {
    return <ChartEmpty />;
  }

  const settings = baseChartSettings(type);

  return (
    <ChartSvg
      model={buildChartModel(dataset, settings)}
      settings={settings}
      height={CARD_CHART_HEIGHT}
    />
  );
}
