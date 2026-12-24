import { faker } from '@faker-js/faker';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportChart } from '@irene/api/services/saved-report';

import {
  buildChartColumns,
  buildMeasureRows,
  buildSeverityRows,
  FINDINGS_CHART,
  MEASURES_CHART,
  renderChartView,
  SEVERITY_CHART,
  SEVERITY_NAMES,
} from '@tests/chart-view';

import { renderWithRouterContext } from '@tests/render';

import { ChartView } from './chart-view';

const CHART: ApiReportChart = { type: 'bar', x: 'app', y: ['findings'], series: null };

const ROWS = [
  { app: 'Wallet', findings: 4 },
  { app: 'Shop', findings: 2 },
];

const COLUMNS = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'findings', label: 'Findings', type: 'integer', is_default: true },
];

const view = (isUnfiltered?: boolean) => (
  <ChartView
    chart={CHART}
    rows={ROWS}
    columns={COLUMNS}
    saved={null}
    isUnfiltered={isUnfiltered}
    onSavedChange={() => undefined}
    isCustomizeOpen={false}
    onCustomizeOpenChange={() => undefined}
  />
);

describe('ChartView filter note', () => {
  it('says the filters do not apply to a chart Luna could not filter', async () => {
    await renderWithRouterContext(view(true));

    expect(screen.getByText(akMT('reportModule.view.chartNotFiltered'))).toBeInTheDocument();
  });

  it('says nothing on a chart the filters narrow', async () => {
    await renderWithRouterContext(view(false));

    expect(screen.queryByText(akMT('reportModule.view.chartNotFiltered'))).not.toBeInTheDocument();
  });
});

describe('ChartView header and legend', () => {
  const apps = Array.from({ length: 14 }, (_, at) => ({
    app: `${faker.string.alpha(5)}-${at}`,
    severity: at % 2 ? 'High' : 'Low',
    findings: faker.number.int({ min: 1, max: 30 }),
  }));

  const columns = [
    ...COLUMNS,
    { field: 'severity', label: 'Severity', type: 'string', is_default: true },
  ];

  const draw = (chart: ApiReportChart, rows: Array<Record<string, unknown>>) =>
    renderWithRouterContext(
      <ChartView
        chart={chart}
        rows={rows}
        columns={columns}
        saved={null}
        onSavedChange={() => undefined}
        isCustomizeOpen={false}
        onCustomizeOpenChange={() => undefined}
      />
    );

  it('writes no total in the header and no legend for one series', async () => {
    const { container } = await draw(CHART, ROWS);

    expect(container.querySelector('[data-test-chart-total]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-test-chart-legend]')).not.toBeInTheDocument();
  });

  it('shows a legend with each series total for two series, and no total in the header', async () => {
    const { container } = await draw(
      { type: 'stacked_bar', x: 'app', y: ['findings'], series: 'severity' },
      apps
    );

    const high = apps
      .filter((row) => row.severity === 'High')
      .reduce((sum, row) => sum + row.findings, 0);

    expect(container.querySelector('[data-test-chart-legend-item="High"]')).toHaveTextContent(
      String(high)
    );
  });

  it('says in the subtitle how many of the categories are shown when the top cut trims them', async () => {
    const { container } = await draw(CHART, apps);

    expect(container.querySelector('[data-test-chart-subtitle]')).toHaveTextContent(
      akMT('reportModule.view.showingOf', { shown: 10, total: apps.length, noun: 'app' })
    );
  });
});

describe('ChartView states', () => {
  const toolbar = () => document.querySelector('[data-test-chart-toolbar]');

  it('shows single figures for a number chart, with no toolbar', async () => {
    const columns = buildChartColumns();
    const rows = buildMeasureRows(2);

    await renderChartView({
      chart: { type: 'number', x: null, y: ['findings'], series: null },
      rows,
      columns,
    });

    expect(document.querySelector('[data-test-figure="findings"]')).toBeInTheDocument();
    expect(toolbar()).not.toBeInTheDocument();
  });

  it('says there is nothing to draw when every value is zero, with no toolbar', async () => {
    const rows = buildMeasureRows(3).map((row) => ({ ...row, findings: 0 }));

    await renderChartView({ chart: FINDINGS_CHART, rows, columns: buildChartColumns() });

    expect(document.querySelector('[data-test-chart-empty]')).toBeInTheDocument();
    expect(toolbar()).not.toBeInTheDocument();
  });

  it('draws a saved type the chart no longer offers as the type Luna chose', async () => {
    await renderChartView({
      chart: FINDINGS_CHART,
      rows: buildMeasureRows(3),
      columns: buildChartColumns(),
      saved: { type: 'heatmap' },
    });

    expect(
      screen.getByRole('button', { name: akMT('reportModule.view.chartBar') })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('draws two measures as bars and a line when Luna chose it', async () => {
    await renderChartView({
      chart: { ...MEASURES_CHART, type: 'bar_line' },
      rows: buildMeasureRows(3),
      columns: buildChartColumns(),
    });

    expect(
      screen.getByRole('button', { name: akMT('reportModule.view.chartBarLine') })
    ).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('ChartView legend', () => {
  const legendItem = (key: string) =>
    document.querySelector<HTMLElement>(`[data-test-chart-legend-item="${key}"]`);

  it('hides a series from its legend entry, names it under the chart, and shows it again', async () => {
    await renderChartView({
      chart: SEVERITY_CHART,
      rows: buildSeverityRows(3),
      columns: buildChartColumns(),
    });

    const [critical = '', high = ''] = SEVERITY_NAMES;
    const criticalItem = legendItem(critical);
    const highItem = legendItem(high);

    if (!criticalItem || !highItem) {
      throw new Error('The legend has no severities.');
    }

    await userEvent.click(criticalItem);
    await userEvent.click(highItem);

    const note = document.querySelector<HTMLElement>('[data-test-chart-hidden-note]');

    expect(note).toHaveTextContent(`${critical}, ${high}`);

    await userEvent.click(highItem);

    expect(highItem).toHaveAttribute('aria-pressed', 'true');
    expect(note).not.toHaveTextContent(high);

    await userEvent.click(
      within(note ?? document.body).getByRole('button', {
        name: akMT('reportModule.view.showAllSeries'),
      })
    );

    expect(criticalItem).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-test-chart-hidden-note]')).not.toBeInTheDocument();
  });
});
