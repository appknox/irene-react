import { formatCellValue } from '@/features/reports/utils/report-data';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
  ChartTone,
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
  /** Whether the reader picked its colour, which then wins over a category's tone. */
  custom?: boolean;
}

/** One category the chart draws: an app, a month. */
export interface ChartItem {
  label: string;
  sub: string;
  values: Record<string, number>;
  /** The colour its tone gives it, for a pie slice or a lone series' bar. */
  color?: string;
  /** Whether values written on its colour read dark, as on yellow. */
  darkText?: boolean;
  /** The platform the report's platform column names for it, which a ranking marks with a dot. */
  platform?: Platform;
}

/**
 * Names a category as the chart writes it: its label, followed by its sub-label when it has one,
 * as "Mar 2025".
 *
 * @param item - The category, or anything carrying its label and sub-label.
 * @returns The category's name.
 */
export const itemName = ({ label, sub }: Pick<ChartItem, 'label' | 'sub'>) =>
  sub ? [label, sub].join(' ') : label;

/**
 * Reads a category out with every shown series' value, as "Mar 2025: 3 Critical, 2 High", for the
 * accessible name of its column or row.
 *
 * @param item - The category.
 * @param visible - The series the chart shows.
 * @returns The category's name and values.
 */
export function itemSummary(item: ChartItem, visible: ChartSeries[]) {
  const values = visible.map((series) => [item.values[series.key] ?? 0, series.label].join(' '));

  return `${itemName(item)}: ${values.join(', ')}`;
}

/** The platforms a category can carry, named as their tones. */
export type Platform = 'android' | 'ios';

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

/** The colour of each tone, and whether values written on it read dark, as on yellow. */
export const TONE_COLORS: Record<ChartTone, { color: string; darkText: boolean }> = {
  critical: { color: 'var(--color-severity-critical)', darkText: false },
  high: { color: 'var(--color-severity-high)', darkText: false },
  medium: { color: 'var(--color-severity-medium)', darkText: true },
  low: { color: 'var(--color-severity-low)', darkText: false },
  passed: { color: 'var(--color-severity-passed)', darkText: false },
  untested: { color: 'var(--color-severity-untested)', darkText: false },
  android: { color: 'var(--color-android)', darkText: false },
  ios: { color: 'var(--color-ios)', darkText: false },
  success: { color: 'var(--color-success)', darkText: false },
  warning: { color: 'var(--color-warning)', darkText: true },
  danger: { color: 'var(--color-danger)', darkText: false },
  info: { color: 'var(--color-info)', darkText: false },
  neutral: { color: 'var(--color-neutral-400)', darkText: false },
};

/** Severities in the order they stack, as the design locks them. */
const SEVERITIES = ['critical', 'high', 'medium', 'low', 'passed', 'untested'] as const;

type Severity = (typeof SEVERITIES)[number];

const _isSeverity = (tone: ChartTone | undefined): tone is Severity =>
  SEVERITIES.some((severity) => severity === tone);

/** What Luna's reports without tones call each severity, so older saved reports keep their colours. */
const SEVERITY_LABELS: Record<string, Severity> = {
  Critical: 'critical',
  High: 'high',
  Medium: 'medium',
  Low: 'low',
  Passed: 'passed',
  Untested: 'untested',
};

/** Platforms keep the colours they have everywhere else in Appknox, for reports without tones. */
const PLATFORM_TONES: Record<string, ChartTone> = { android: 'android', ios: 'ios' };

/** The colours other series take in turn. */
export const PALETTE = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
];

const _number = (value: unknown) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

/** The tone of a value: the one Luna sent, else what its name says for the severities and platforms. */
const _toneOf = (label: string, tones: ApiReportChart['tones']): ChartTone | undefined =>
  tones?.[label] ?? SEVERITY_LABELS[label] ?? PLATFORM_TONES[label.toLowerCase()];

/** The series for these names: severities in their order and colours, the rest by tone or from the palette. */
const _series = (
  entries: Array<{ key: string; label: string }>,
  tones: ApiReportChart['tones']
): ChartSeries[] => {
  const toned = entries.map((entry) => ({ ...entry, tone: _toneOf(entry.label, tones) }));

  if (toned.length > 0 && toned.every((entry) => _isSeverity(entry.tone))) {
    return SEVERITIES.flatMap((severity) =>
      toned
        .filter((entry) => entry.tone === severity)
        .map((entry) => ({
          key: entry.key,
          label: entry.label,
          ...TONE_COLORS[severity],
          locked: true,
        }))
    );
  }

  return toned.map(({ tone, ...entry }, index) => ({
    ...entry,
    color: tone ? TONE_COLORS[tone].color : (PALETTE[index % PALETTE.length] ?? PALETTE[0] ?? ''),
    darkText: tone ? TONE_COLORS[tone].darkText : false,
    locked: false,
  }));
};

/** A category: its name, and what else tells it apart, such as the platform of an app. */
interface Category {
  label: string;
  sub: string;
  platform?: Platform;
}

const _platformOf = (value: string): Platform | undefined => {
  const lower = value.trim().toLowerCase();

  return lower === 'android' || lower === 'ios' ? lower : undefined;
};

/** Adds value to the category's series, creating the category on first sight so the report's order is kept. */
const _add = (items: Map<string, ChartItem>, category: Category, key: string, value: number) => {
  const id = `${category.label}\u0000${category.sub}`;
  const item: ChartItem = items.get(id) ?? { ...category, values: {} };

  item.values[key] = (item.values[key] ?? 0) + value;
  items.set(id, item);
};

/**
 * Gives each category the colour its tone has, and puts categories that are all severities in
 * severity order unless they follow each other in time.
 */
const _items = (items: ChartItem[], tones: ApiReportChart['tones'], ordered: boolean) => {
  const toned = items.map((item) => {
    const tone = tones?.[item.label];

    return { item: tone ? { ...item, ...TONE_COLORS[tone] } : item, tone };
  });

  const bySeverity = !ordered && toned.length > 0 && toned.every(({ tone }) => _isSeverity(tone));

  const rank = (tone: ChartTone | undefined) =>
    SEVERITIES.findIndex((severity) => severity === tone);

  return (bySeverity ? [...toned].sort((a, b) => rank(a.tone) - rank(b.tone)) : toned).map(
    ({ item }) => item
  );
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

  const categoryOf = (row: ApiReportRow): Category => {
    const subs = subFields.map((field) => formatCellValue(row[field])).filter(Boolean);
    const platform = subs.map(_platformOf).find(Boolean);

    return { label: formatCellValue(row[x]), sub: subs.join(' · '), ...(platform && { platform }) };
  };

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
    series: _series(entries, chart.tones),
    items: _items([...items.values()], chart.tones, isOrderedChart(chart)),
    maxSlices: chart.max_slices,
  };
}
