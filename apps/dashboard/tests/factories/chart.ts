import { faker } from '@faker-js/faker';

import {
  DEFAULT_CHART_SETTINGS,
  type ChartSettings,
} from '@/features/reports/utils/chart/chart-settings';

import type {
  ChartDataset,
  ChartItem,
  ChartSeries,
} from '@/features/reports/utils/chart/chart-dataset';

/** One series a chart draws: a measure in a hex colour, unless a test pins a severity. */
export const buildDatasetSeries = (overrides: Partial<ChartSeries> = {}): ChartSeries => ({
  key: faker.string.alpha(8),
  label: faker.commerce.productName(),
  color: faker.color.rgb({ format: 'hex' }),
  darkText: false,
  locked: false,
  ...overrides,
});

/** One category of a chart, with a value for each of the series given. */
export const buildDatasetItem = (
  series: readonly ChartSeries[],
  overrides: Partial<ChartItem> = {}
): ChartItem => ({
  label: `${faker.string.alpha(6)}-${faker.string.numeric(4)}`,
  sub: '',
  values: Object.fromEntries(
    series.map((entry) => [entry.key, faker.number.int({ min: 1, max: 60 })])
  ),
  ...overrides,
});

/** What a chart is drawn from: a few categories of one or more series. */
export const buildDataset = (
  overrides: Partial<ChartDataset> & { count?: number } = {}
): ChartDataset => {
  const { count = 4, ...rest } = overrides;
  const series = rest.series ?? [buildDatasetSeries()];

  return {
    ordered: false,
    xTitle: faker.word.noun(),
    yTitle: faker.word.noun(),
    noun: faker.word.noun(),
    series,
    items: Array.from({ length: count }, () => buildDatasetItem(series)),
    ...rest,
  };
};

/** The chart settings as the design defaults them, with a test's changes over them. */
export const buildChartSettings = (overrides: Partial<ChartSettings> = {}): ChartSettings => ({
  ...DEFAULT_CHART_SETTINGS,
  ...overrides,
});
