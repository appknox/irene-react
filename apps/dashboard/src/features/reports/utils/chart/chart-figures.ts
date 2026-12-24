import { getIntl } from '@irene/translations/intl';
import { formatCellValue } from '@/features/reports/utils/report-data';
import type { ApiReportChartCompare } from '@irene/api/services/report';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

/** Whether a change is good news, bad news or neither. */
export type FigureTone = 'good' | 'bad' | 'neutral';

/** The change a tile shows against the previous build (or the previous period). */
export interface FigureDelta {
  /** Latest minus previous; zero reads "No change". */
  amount: number;
  /** The change as a whole percentage of the previous value; null when that was zero. */
  percent: number | null;
  previous: number;
  isUp: boolean;
  tone: FigureTone;
}

/** One tile of a report that totals to single figures. */
export interface Figure {
  field: string;
  label: string;
  value: string;
  delta: FigureDelta | null;
  /** The measure over the report's periods, oldest first; at least two points, or empty. */
  trend: number[];
}

/** What the preview says about the previous build, for a number chart. */
export interface FigureComparison {
  previous?: Record<string, number | null>;
  compare?: ApiReportChartCompare;
}

const _number = (value: unknown) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

/** A tile's value: a number with thousands separators (24,194), anything else as the table shows it. */
const _figure = (value: unknown) =>
  typeof value === 'number' ? getIntl().formatNumber(value) : formatCellValue(value);

/** The tone of a change: neutral when nothing changed or Luna names no good direction; else by its direction. */
const _tone = (amount: number, good: 'up' | 'down' | null | undefined): FigureTone => {
  if (!amount || !good) {
    return 'neutral';
  }

  return amount > 0 === (good === 'up') ? 'good' : 'bad';
};

const _delta = (amount: number, previous: number, tone: FigureTone): FigureDelta => ({
  amount,
  previous,
  isUp: amount > 0,
  percent: previous > 0 ? Math.round((Math.abs(amount) / previous) * 100) : null,
  tone,
});

/**
 * The tiles for a number chart. Luna's `previous` gives each total one build earlier, and
 * `compare.good` the direction that is good for it (without it a change is neutral). Failing
 * that, when the chart names an x column and the report has several rows, they are periods in
 * order: the value is the latest, the delta is against the one before, and the periods draw a sparkline.
 * A report with one row and no comparison has just a label and a value per measure.
 *
 * @param chart - Luna's choice: the measures to show.
 * @param rows - The report's rows.
 * @param columns - The report's columns, for names.
 * @param comparison - The previous build's values and which direction is good, if Luna sent them.
 * @returns One figure per measure.
 */
export function buildFigures(
  chart: ApiReportChart,
  rows: ApiReportRow[],
  columns: ApiSavedReportColumn[],
  comparison: FigureComparison = {}
): Figure[] {
  const labelOf = new Map(columns.map((column) => [column.field, column.label]));
  const isSeries = Boolean(chart.x) && rows.length > 1;

  return chart.y.map((field) => {
    const label = labelOf.get(field) ?? field;
    const values = isSeries ? rows.map((row) => _number(row[field])) : [];
    const shown = isSeries ? rows[rows.length - 1] : rows[0];
    const earlier = isSeries ? values[values.length - 2] : comparison.previous?.[field];
    const amount = _number(shown?.[field]) - (earlier ?? 0);
    const tone = _tone(amount, comparison.compare?.good[field]);

    return {
      field,
      label,
      value: _figure(shown?.[field]),
      delta: earlier === undefined || earlier === null ? null : _delta(amount, earlier, tone),
      trend: values,
    };
  });
}
