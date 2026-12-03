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
