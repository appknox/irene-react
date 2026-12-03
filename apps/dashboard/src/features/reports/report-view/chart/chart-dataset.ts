import { formatCellValue } from '@/features/reports/utils';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { isOrderedChart } from './chart-types';

/** One series the chart draws: a severity, a platform or a measure. */
export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  /** Whether values written on it read dark, as on yellow. */
  darkText: boolean;
  /** Severity series keep their colours and names everywhere in Appknox. */
  locked: boolean;
}

/** One category the chart draws: an app, a month. */
export interface ChartItem {
  label: string;
  sub: string;
  values: Record<string, number>;
}

/** What a report's chart is drawn from, in the design's shape. */
export interface ChartDataset {
  /** Whether the categories follow each other in time, which only a line suits. */
  ordered: boolean;
  xTitle: string;
  yTitle: string;
  /** What a category is, for "Showing 10 of 60 apps". */
  noun: string;
  series: ChartSeries[];
  items: ChartItem[];
  /** For a pie or donut: Luna's cap on the slices drawn before the rest become "Other". */
  maxSlices?: number;
}

/** Severities in the order they stack, with their fixed colours, as the design locks them. */
const SEVERITIES: Array<{ label: string; color: string; darkText: boolean }> = [
  { label: 'Critical', color: 'var(--color-severity-critical)', darkText: false },
  { label: 'High', color: 'var(--color-severity-high)', darkText: false },
  { label: 'Medium', color: 'var(--color-severity-medium)', darkText: true },
  { label: 'Low', color: 'var(--color-severity-low)', darkText: false },
  { label: 'Passed', color: 'var(--color-severity-passed)', darkText: false },
  { label: 'Untested', color: 'var(--color-severity-untested)', darkText: false },
];

/** Platforms keep the colours they have everywhere else in Appknox. */
const PLATFORM_COLORS: Record<string, string> = {
  android: 'var(--color-android)',
  ios: 'var(--color-ios)',
};

/** The colours other series take in turn. */
export const PALETTE = [
  'var(--color-info)',
  'var(--color-primary)',
  'var(--color-teal-400)',
  'var(--color-orange-500)',
  'var(--color-success)',
  'var(--color-neutral-500)',
];

const _number = (value: unknown) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

/** The series for these names: severities in their order and colours, platforms in theirs, the rest from the palette. */
const _series = (entries: Array<{ key: string; label: string }>): ChartSeries[] => {
  const severities = entries.map((entry) =>
    SEVERITIES.find((severity) => severity.label === entry.label)
  );

  if (entries.length > 0 && severities.every(Boolean)) {
    return SEVERITIES.flatMap((severity) => {
      const entry = entries.find((candidate) => candidate.label === severity.label);

      return entry
        ? [{ ...entry, color: severity.color, darkText: severity.darkText, locked: true }]
        : [];
    });
  }

  return entries.map((entry, index) => ({
    ...entry,
    color:
      PLATFORM_COLORS[entry.label.toLowerCase()] ??
      PALETTE[index % PALETTE.length] ??
      'var(--color-info)',
    darkText: false,
    locked: false,
  }));
};

/** A category: its name, and what else tells it apart, such as the platform of an app. */
interface Category {
  label: string;
  sub: string;
}

/** Adds value to the category's series, creating the category on first sight so the report's order is kept. */
const _add = (items: Map<string, ChartItem>, category: Category, key: string, value: number) => {
  const id = `${category.label}\u0000${category.sub}`;
  const item = items.get(id) ?? { ...category, values: {} };

  item.values[key] = (item.values[key] ?? 0) + value;
  items.set(id, item);
};

/**
 * The chart's data from what Luna chose and every row of the report.
 *
 * With a series column (a split such as severity), each of its values is a
 * series of the first measure; otherwise each measure is a series. The
 * report's other shown columns, such as an app's platform, tell categories
 * apart and are written after the name, so the same package on Android and
 * iOS stays two bars. Rows that share a category add up.
 *
 * @param chart - Luna's choice of chart.
 * @param rows - Every row of the report.
 * @param columns - The report's columns, for names.
 * @returns The dataset, or null for a chart without categories (a single figure).
 */
export function buildChartDataset(
  chart: ApiReportChart,
  rows: ApiReportRow[],
  columns: ApiSavedReportColumn[]
): ChartDataset | null {
  if (chart.type === 'number' || !chart.x) {
    return null;
  }

  const labelOf = new Map(columns.map((column) => [column.field, column.label]));
  const x = chart.x;

  const subFields = columns
    .filter((column) => column.is_default && ![x, chart.series, ...chart.y].includes(column.field))
    .map((column) => column.field);

  const categoryOf = (row: ApiReportRow): Category => ({
    label: formatCellValue(row[x]),
    sub: subFields
      .map((field) => formatCellValue(row[field]))
      .filter(Boolean)
      .join(' · '),
  });

  const items = new Map<string, ChartItem>();
  let entries: Array<{ key: string; label: string }>;

  if (chart.series) {
    const seriesField = chart.series;
    const measure = chart.y[0] ?? '';
    const names = [...new Set(rows.map((row) => formatCellValue(row[seriesField])))];

    entries = names.map((name) => ({ key: name, label: name }));

    rows.forEach((row) =>
      _add(items, categoryOf(row), formatCellValue(row[seriesField]), _number(row[measure]))
    );
  } else {
    entries = chart.y.map((field) => ({ key: field, label: labelOf.get(field) ?? field }));

    rows.forEach((row) =>
      chart.y.forEach((field) => _add(items, categoryOf(row), field, _number(row[field])))
    );
  }

  const xTitle = labelOf.get(x) ?? x;

  return {
    ordered: isOrderedChart(chart),
    xTitle,
    /* Several measures (one per severity, say) share no single name, so the axis goes untitled. */
    yTitle: chart.series || chart.y.length === 1 ? (labelOf.get(chart.y[0] ?? '') ?? '') : '',
    noun: xTitle.toLowerCase(),
    series: _series(entries),
    items: [...items.values()],
    maxSlices: chart.max_slices,
  };
}
