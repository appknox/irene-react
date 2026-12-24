import { faker } from '@faker-js/faker';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { ChartHarness, type ChartHarnessProps } from './chart-harness';
import { renderWithRouterContext } from './render';

/** The severities a severity split draws, in their locked order. */
export const SEVERITY_NAMES = ['Critical', 'High', 'Medium', 'Low'];

/** The columns a chart test draws from: an app, its severity, and two measures. */
export const buildChartColumns = (): ApiSavedReportColumn[] => [
  { field: 'app', label: faker.lorem.word(), type: 'string', is_default: true },
  { field: 'severity', label: faker.lorem.word(), type: 'string', is_default: true },
  { field: 'findings', label: faker.lorem.word(), type: 'integer', is_default: true },
  { field: 'fixed', label: faker.lorem.word(), type: 'integer', is_default: false },
];

const _apps = (count: number) =>
  Array.from({ length: count }, (_, at) => `${faker.internet.domainWord()}-${at}`);

/** Each of count apps with a row per severity, every count above zero. */
export const buildSeverityRows = (count: number): ApiReportRow[] =>
  _apps(count).flatMap((app) =>
    SEVERITY_NAMES.map((severity) => ({
      app,
      severity,
      findings: faker.number.int({ min: 1, max: 40 }),
    }))
  );

/** Each of count apps with its findings and how many of them are fixed, every count above zero. */
export const buildMeasureRows = (count: number): ApiReportRow[] =>
  _apps(count).map((app) => ({
    app,
    findings: faker.number.int({ min: 1, max: 40 }),
    fixed: faker.number.int({ min: 1, max: 40 }),
  }));

/** Findings split by severity, drawn as stacked bars. */
export const SEVERITY_CHART: ApiReportChart = {
  type: 'stacked_bar',
  x: 'app',
  y: ['findings'],
  series: 'severity',
};

/** Findings and fixed findings per app, a series each. */
export const MEASURES_CHART: ApiReportChart = {
  type: 'bar',
  x: 'app',
  y: ['findings', 'fixed'],
  series: null,
};

/** Findings per app, one series. */
export const FINDINGS_CHART: ApiReportChart = {
  type: 'bar',
  x: 'app',
  y: ['findings'],
  series: null,
};

/**
 * Renders a report's chart that keeps its own settings and opens its own
 * Customize panel, as the report page does.
 *
 * @param props - The chart, its rows and columns, and anything saved.
 * @returns The testing-library result.
 */
export const renderChartView = (props: Readonly<ChartHarnessProps>) =>
  renderWithRouterContext(<ChartHarness {...props} />);
