import { useMemo } from 'react';

import type { ApiReportChartSummary } from '@irene/api/services/report';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { ChartFigures } from '@/features/reports/components/chart/chart-figure-tiles';
import { ChartEmpty } from '@/features/reports/components/chart/chart-parts';
import { ChartSvg } from '@/features/reports/components/chart/chart-svg';
import { buildChartDataset } from '@/features/reports/utils/chart/chart-dataset';
import { buildChartModel } from '@/features/reports/utils/chart/chart-model';
import { baseChartSettings } from '@/features/reports/utils/chart/chart-settings';
import { initialChartType } from '@/features/reports/utils/chart/chart-types';

import { CARD_CHART_HEIGHT } from './card-chart-height';

interface CardChartProps {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
  /** For a number chart: each total one build earlier, and which direction is good. */
  previous?: ApiReportChartSummary['previous'];
  compare?: ApiReportChartSummary['compare'];
}

/**
 * A report's chart as the chat card shows it: drawn in the type Luna chose, with
 * no toolbar, type picker, legend or Customize panel; the report page has those.
 *
 * @param props.chart - Luna's choice of chart.
 * @param props.rows - The rows the chart draws.
 * @param props.columns - The report's columns, for names.
 * @param props.previous - For a number chart, each total one build earlier.
 * @param props.compare - For a number chart, what that is against and which direction is good.
 */
export function CardChart({ chart, rows, columns, previous, compare }: Readonly<CardChartProps>) {
  const dataset = useMemo(() => buildChartDataset(chart, rows, columns), [chart, rows, columns]);

  if (chart.type === 'number') {
    return (
      <ChartFigures
        chart={chart}
        rows={rows}
        columns={columns}
        previous={previous}
        compare={compare}
      />
    );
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
