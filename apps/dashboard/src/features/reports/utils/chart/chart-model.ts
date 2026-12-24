import { akMT, getIntl } from '@irene/translations/intl';

import { VERTICAL_BARS_MAX } from './chart-types';
import type { ChartDataset, ChartItem, ChartSeries } from './chart-dataset';
import type { ChartSettings, ChartType } from './chart-settings';

/** A category with its index in the drawn order and its total over the shown series. */
export interface ModelItem extends ChartItem {
  idx: number;
  total: number;
}

/** Everything the chart is drawn from once the settings are applied. */
export interface ChartModel {
  series: ChartSeries[];
  visible: ChartSeries[];
  type: ChartType;
  stacked: boolean;
  percent: boolean;
  log: boolean;
  items: ModelItem[];
  allCount: number;
  ticks: number[];
  domainMax: number;
  pos: (value: number) => number;
  goal: number;
  horizontal: boolean;
  /** Data over time drawn as a line or an area. */
  lines: boolean;
  /** A pie or a donut: slices, no axes. */
  radial: boolean;
  /** A heatmap: cells, no value axis. */
  heat: boolean;
  /** Bars of one measure over a line of another, drawn as two panels that share the category axis. */
  combo: boolean;
  /** A single measure in lying bars, each labelled at its tip: rank, name and a track, with no value axis. */
  ranking: boolean;
  /** The series drawn as bars, and the one drawn as the line, in a bar-and-line chart. */
  comboBar: ChartSeries | null;
  comboLine: ChartSeries | null;
  /** The line panel's own axis in a bar-and-line chart. */
  lineScale: { ticks: number[]; pos: (value: number) => number } | null;
  /** Every category after sorting, before the top cut: what a pie groups into "Other". */
  pool: ModelItem[];
  maxSlices: number | undefined;
  rangeError: boolean;
  severityData: boolean;
  fmt: (value: number) => string;
  fmtAxis: (value: number) => string;
  catTitle: string;
  valTitle: string;
  /** What a category is, for "Showing 10 of 60 apps". */
  noun: string;
  hasSub: boolean;
}

/**
 * Whether the legend shows: always for two series or more unless Customize turned it off,
 * and for one series only when Customize turned it on, since the title names a lone series.
 *
 * @param settings - The chart settings.
 * @param seriesCount - How many series the chart has, hidden ones included.
 * @returns True when the legend is drawn.
 */
export const isLegendShown = (settings: ChartSettings, seriesCount: number) =>
  settings.legend === 'on' || (settings.legend === 'auto' && seriesCount >= 2);

/** The round multiple, 1, 2, 5 or 10, of a power of ten that a rough step rounds up to. */
const _stepMultiple = (ratio: number) => [1, 2, 5].find((multiple) => ratio <= multiple) ?? 10;

/**
 * Round tick values from 0 to past max, about five of them, in steps of 1, 2
 * or 5 times a power of ten, as the design spaces them.
 *
 * @param max - The largest value to cover.
 * @returns The ticks, 0 first.
 */
export function niceTicks(max: number): number[] {
  /* NaN reads as nothing to cover too. */
  if (Number.isNaN(max) || max <= 0) {
    return [0, 1];
  }

  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = _stepMultiple(rough / power) * power;
  const ticks: number[] = [];

  for (let tick = 0; tick <= Math.ceil(max / step) * step + 1e-9; tick += step) {
    ticks.push(Math.round(tick * 1e6) / 1e6);
  }

  return ticks;
}

/**
 * A series as the reader styled it: their colour, its contrast and their name, except a severity,
 * which keeps its own everywhere in Appknox.
 *
 * @param entry - The series as the dataset has it.
 * @param settings - The chart settings, with the reader's colours and names.
 * @returns The series to draw.
 */
function _styledSeries(entry: ChartSeries, settings: ChartSettings): ChartSeries {
  if (entry.locked) {
    return { ...entry, custom: false };
  }

  const picked = settings.colors[entry.key];

  return {
    ...entry,
    color: picked ?? entry.color,
    darkText: readsDark(picked) ?? entry.darkText,
    label: settings.names[entry.key] ?? entry.label,
    custom: picked !== undefined,
  };
}

/** A category's value for a series, 0 when it has none or there is no such series. */
const _valueOf = (item: ChartItem, series: ChartSeries | null) =>
  series ? (item.values[series.key] ?? 0) : 0;

interface LargestOptions {
  percent: boolean;
  stacked: boolean;
  combo: boolean;
  /** The bar series of a bar-and-line chart, null when it is hidden or the chart is another type. */
  comboBar: ChartSeries | null;
  visible: ChartSeries[];
}

/**
 * The largest value the value axis has to reach: 100 for a 100% stack, the bar series' largest on
 * a bar-and-line chart, the largest stack total when stacked, else the largest single value.
 *
 * @param items - The categories drawn, with their totals.
 * @param options - How the chart is built.
 * @returns The largest value, never below 0.
 */
function _largestValue(items: Array<ChartItem & { total: number }>, options: LargestOptions) {
  const { percent, stacked, combo, comboBar, visible } = options;

  if (percent) {
    return 100;
  }

  if (combo) {
    return Math.max(0, ...items.map((item) => _valueOf(item, comboBar)));
  }

  if (stacked) {
    return Math.max(0, ...items.map((item) => item.total));
  }

  return Math.max(0, ...items.flatMap((item) => visible.map((entry) => _valueOf(item, entry))));
}

/**
 * The number format the chart writes values in, from the Numbers settings:
 * multiplier, compact K and M, decimal places, separators, prefix and suffix.
 *
 * @param settings - The chart settings.
 * @param percent - Whether the axis shows shares, written as whole percentages.
 * @returns The formatter.
 */
export function makeFormatter(settings: ChartSettings, percent: boolean) {
  return (value: number) => {
    if (percent) {
      return `${Math.round(value)}%`;
    }

    let scaled = value * (Number(settings.multiply) || 1);
    let unit = '';

    if (settings.compact && Math.abs(scaled) >= 1e6) {
      [scaled, unit] = [scaled / 1e6, 'M'];
    } else if (settings.compact && Math.abs(scaled) >= 1e3) {
      [scaled, unit] = [scaled / 1e3, 'K'];
    }

    const digits =
      settings.decimals === 'auto' ? Number(!Number.isInteger(scaled)) : Number(settings.decimals);

    const text = getIntl().formatNumber(scaled, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: settings.separators,
    });

    return `${settings.prefix}${text}${unit}${settings.suffix}`;
  };
}

/**
 * A label cut to max characters in the middle, so both ends stay readable:
 * "com.demo…banking".
 *
 * @param text - The label.
 * @param max - The most characters to keep, the ellipsis included.
 * @returns The label, cut when it is longer.
 */
export function middleEllipsis(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }

  const kept = Math.max(2, max - 1);

  return `${text.slice(0, Math.ceil(kept / 2))}…${text.slice(text.length - Math.floor(kept / 2))}`;
}

/** The categories in the order the settings ask for; data over time keeps its order. */
const _sortItems = (
  items: ModelItem[],
  dataset: ChartDataset,
  settings: ChartSettings,
  visible: ChartSeries[]
) => {
  if (dataset.ordered || settings.sort === 'report') {
    return items;
  }

  if (settings.sort === 'largest') {
    return [...items].sort((a, b) => b.total - a.total);
  }

  if (settings.sort === 'smallest') {
    return [...items].sort((a, b) => a.total - b.total);
  }

  if (!dataset.series[0]?.locked) {
    return items;
  }

  /* Most critical first: by critical, then high, and so on. */
  return [...items].sort((a, b) => {
    for (const series of visible) {
      const difference = (b.values[series.key] ?? 0) - (a.values[series.key] ?? 0);

      if (difference) {
        return difference;
      }
    }

    return 0;
  });
};

/** How many categories show: all for data over time, ten of a long list on Auto. */
const _topCount = (dataset: ChartDataset, settings: ChartSettings, count: number) => {
  if (dataset.ordered || settings.top === 'all') {
    return Infinity;
  }

  if (settings.top === 'auto') {
    return count > 12 ? 10 : Infinity;
  }

  return Number(settings.top);
};

/** The value axis: its ticks and where it ends, on a log scale or a linear one within the Range. */
const _scale = (settings: ChartSettings, max: number, isLog: boolean) => {
  const low = settings.min === '' ? null : Number(settings.min);
  const high = settings.max === '' ? null : Number(settings.max);
  const rangeError = low !== null && high !== null && high <= low;
  const lo = !rangeError && low !== null && Number.isFinite(low) ? low : 0;
  const hi = !rangeError && high !== null && Number.isFinite(high) && high > lo ? high : null;

  if (isLog) {
    const ticks = [0];
    let power = 1;

    while (power < (hi ?? Math.max(max, 1))) {
      ticks.push(power);
      power *= 10;
    }

    ticks.push(power);

    return { ticks, lo, domainMax: hi ?? power, rangeError };
  }

  if (hi === null) {
    const ticks = niceTicks(max);

    return { ticks, lo, domainMax: ticks[ticks.length - 1] ?? 1, rangeError };
  }

  return { ticks: niceTicks(hi).filter((tick) => tick <= hi), lo, domainMax: hi, rangeError };
};

/**
 * The chart once its settings are applied: the series shown, the categories in
 * order and trimmed to the top, the value axis, the number format, and whether
 * the bars lie down (more than eight categories, not over time).
 *
 * @param dataset - What the chart is drawn from.
 * @param settings - The chart settings.
 * @returns The model the chart draws.
 */
export function buildChartModel(dataset: ChartDataset, settings: ChartSettings): ChartModel {
  const series = dataset.series.map((entry) => _styledSeries(entry, settings));

  const visible = series.filter((entry) => !settings.hidden.includes(entry.key));
  const wantsOrder = settings.type === 'line' || settings.type === 'area';
  const type: ChartType = wantsOrder && !dataset.ordered ? 'stacked' : settings.type;
  const lines = type === 'line' || type === 'area';
  const radial = type === 'pie' || type === 'donut';
  const heat = type === 'heatmap';
  const combo = type === 'bar_line';
  const comboBar = combo ? (visible.find((entry) => entry === series[0]) ?? null) : null;
  const comboLine = combo ? (visible.find((entry) => entry === series[1]) ?? null) : null;

  const totalled = dataset.items.map((item, idx) => ({
    ...item,
    idx,
    total: visible.reduce((sum, entry) => sum + (item.values[entry.key] ?? 0), 0),
  }));

  const sorted = _sortItems(totalled, dataset, settings, visible);
  const items = sorted.slice(0, _topCount(dataset, settings, sorted.length));

  const stacked =
    type === 'stacked' || type === 'horizontal' || (type === 'area' && visible.length > 1);

  const percent = stacked && settings.stack100;

  const largest = _largestValue(items, { percent, stacked, combo, comboBar, visible });

  const goal = (settings.goalOn && !percent && Number(settings.goalValue)) || 0;
  const isLog = settings.log && !stacked;

  const horizontal =
    type === 'horizontal' ||
    (!lines && !radial && !heat && !combo && !dataset.ordered && items.length > VERTICAL_BARS_MAX);

  const ranking =
    horizontal &&
    visible.length === 1 &&
    !percent &&
    !isLog &&
    !goal &&
    settings.values !== 'off' &&
    settings.max === '' &&
    settings.min === '';

  /* A ranking's longest bar fills its track, so its scale ends at the largest value. */
  const scale = ranking
    ? { ticks: [0, largest || 1], lo: 0, domainMax: largest || 1, rangeError: false }
    : _scale(settings, Math.max(largest, goal), isLog);

  const { ticks, lo, domainMax, rangeError } = scale;

  const pos = (value: number) => {
    const clamped = Math.min(Math.max(value, lo), domainMax);

    return isLog
      ? Math.log10(1 + clamped) / Math.log10(1 + domainMax)
      : (clamped - lo) / (domainMax - lo || 1);
  };

  const lineMax = Math.max(0, ...items.map((item) => _valueOf(item, comboLine)));

  const rightTicks = niceTicks(lineMax);
  const rightTop = rightTicks[rightTicks.length - 1] || 1;

  return {
    series,
    visible,
    type,
    stacked,
    percent,
    log: isLog,
    items,
    allCount: sorted.length,
    ticks,
    domainMax,
    pos,
    goal,
    horizontal,
    ranking,
    lines,
    radial,
    heat,
    combo,
    comboBar,
    comboLine,
    lineScale: combo
      ? { ticks: rightTicks, pos: (value) => Math.min(Math.max(value, 0), rightTop) / rightTop }
      : null,
    pool: sorted,
    maxSlices: dataset.maxSlices,
    rangeError,
    severityData: Boolean(dataset.series[0]?.locked),
    fmt: makeFormatter(settings, false),
    fmtAxis: makeFormatter(settings, percent),
    catTitle: settings.xTitle ?? dataset.xTitle,
    valTitle: percent
      ? akMT('reportModule.view.shareOf', {
          measure: (settings.yTitle ?? dataset.yTitle).toLowerCase() || '—',
        })
      : (settings.yTitle ?? dataset.yTitle),
    noun: dataset.noun,
    hasSub: dataset.items.some((item) => item.sub),
  };
}

/* Relative luminance of a hex colour, for choosing the text that reads on it. */
const _channel = (value: number) =>
  value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

const _luminance = (hex: string) => {
  const digits = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1];

  if (!digits) {
    return null;
  }

  const [r, g, b] = [0, 2, 4].map((at) => _channel(parseInt(digits.slice(at, at + 2), 16) / 255));

  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};

const _contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * Whether dark text reads better than white on a colour, by contrast; null for
 * a colour that is not a hex value (a theme variable keeps its own setting).
 *
 * @param color - The colour, as #rrggbb.
 * @returns True for dark text, false for white, or null.
 */
export function readsDark(color: string | undefined): boolean | null {
  const luminance = color ? _luminance(color) : null;

  if (luminance === null) {
    return null;
  }

  /* The dark text is the page's own, #171717. */
  return _contrast(luminance, _luminance('#171717') ?? 0) > _contrast(luminance, 1);
}
