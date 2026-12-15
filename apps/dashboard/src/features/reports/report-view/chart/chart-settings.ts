/** How the chart draws its series. */
export type ChartType =
  'stacked' | 'grouped' | 'horizontal' | 'line' | 'area' | 'pie' | 'donut' | 'bar_line' | 'heatmap';

/** How the chart orders its categories. */
export type ChartSort = 'severity' | 'largest' | 'smallest' | 'report';

/** How many categories the chart shows. */
export type ChartTop = 'auto' | '10' | '25' | 'all';

/** Which values are written on the chart. */
export type ChartValues = 'auto' | 'all' | 'off';

/**
 * Everything Customize can change about a report's chart, as the design keeps
 * it. Saved in the view's `chart` with the report.
 */
export interface ChartSettings {
  type: ChartType;
  hidden: string[];
  sort: ChartSort;
  top: ChartTop;
  values: ChartValues;
  legend: 'auto' | 'on' | 'off';
  stack100: boolean;
  goalOn: boolean;
  goalValue: number | string;
  xTitle: string | null;
  yTitle: string | null;
  showXAxis: boolean;
  showYAxis: boolean;
  showXLabels: boolean;
  showYLabels: boolean;
  grid: boolean;
  /** A ranking's place numbers (1, 2, 3 …) before each name. */
  ranks: boolean;
  log: boolean;
  min: string;
  max: string;
  decimals: 'auto' | '0' | '1' | '2' | '3';
  separators: boolean;
  compact: boolean;
  prefix: string;
  suffix: string;
  multiply: number | string;
  colors: Record<string, string>;
  names: Record<string, string>;
}

/** The chart as the report draws it before anything is customised: the design's defaults. */
export const DEFAULT_CHART_SETTINGS: ChartSettings = {
  type: 'stacked',
  hidden: [],
  sort: 'severity',
  top: 'auto',
  values: 'auto',
  legend: 'auto',
  stack100: false,
  goalOn: false,
  goalValue: 10,
  xTitle: null,
  yTitle: null,
  showXAxis: true,
  showYAxis: true,
  showXLabels: true,
  showYLabels: true,
  grid: true,
  ranks: true,
  log: false,
  min: '',
  max: '',
  decimals: 'auto',
  separators: true,
  compact: false,
  prefix: '',
  suffix: '',
  multiply: 1,
  colors: {},
  names: {},
};

/**
 * The settings a report's chart starts from: the defaults, drawn as the type
 * Luna chose.
 *
 * @param type - The type Luna's choice is drawn as.
 * @returns The settings before any change.
 */
export const baseChartSettings = (type: ChartType): ChartSettings => ({
  ...DEFAULT_CHART_SETTINGS,
  type,
});

/**
 * The settings on screen: the base with whatever the view saved over it.
 *
 * @param base - The settings before any change.
 * @param saved - The view's saved chart settings, if any.
 * @returns The settings to draw with.
 */
export const resolveChartSettings = (
  base: ChartSettings,
  saved: Record<string, unknown> | null | undefined
) => ({ ...base, ...(saved ?? {}) }) as ChartSettings;

/**
 * What to save after a change: nothing when the settings are back at the base,
 * so resetting clears the change instead of saving the defaults.
 *
 * @param base - The settings before any change.
 * @param next - The settings after the change.
 * @returns The settings to keep in the view, or null.
 */
export const toSavedChartSettings = (
  base: ChartSettings,
  next: ChartSettings
): Record<string, unknown> | null =>
  JSON.stringify(next) === JSON.stringify(base) ? null : { ...next };
