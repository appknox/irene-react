import type { ApiReportChart, ApiSavedReportColumn } from '@irene/api/services/saved-report';
import { akMT } from '@irene/translations/intl';

/**
 * The name on the chart's card, from the columns it draws, since Luna does not
 * name a chart: "Apps by Platform", or "Findings by Severity per App" when the
 * bars are split into series. A chart of single figures is named by them.
 *
 * @param chart - Luna's choice of chart.
 * @param columns - The report's columns, for their names.
 */
export function chartTitle(chart: ApiReportChart, columns: ApiSavedReportColumn[]): string {
  const labelOf = (field: string) =>
    columns.find((column) => column.field === field)?.label ?? field;

  const measure = chart.y.map(labelOf).join(', ');

  if (chart.type === 'number' || !chart.x) {
    return measure;
  }

  if (chart.series) {
    return akMT('reportModule.view.chartTitleBySeries', {
      measure,
      series: labelOf(chart.series),
      category: labelOf(chart.x),
    });
  }

  return akMT('reportModule.view.chartTitleBy', { measure, category: labelOf(chart.x) });
}
