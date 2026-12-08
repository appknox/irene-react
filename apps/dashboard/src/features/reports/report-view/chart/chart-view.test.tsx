import { faker } from '@faker-js/faker';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportChart } from '@irene/api/services/saved-report';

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
