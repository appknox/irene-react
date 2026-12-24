import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { CardChart } from './card-chart';
import { CARD_CHART_HEIGHT } from './card-chart-height';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'severity', label: 'Severity', type: 'string', is_default: true },
  { field: 'findings', label: 'Findings', type: 'number', is_default: true },
];

const APPS = ['a', 'b', 'c', 'd', 'e'];

const ROWS = APPS.flatMap((app, index) =>
  ['High', 'Low'].map((severity) => ({
    app,
    severity,
    findings: (index + 1) * (severity === 'High' ? 3 : 1),
  }))
);

const chart = (patch: Partial<ApiReportChart>): ApiReportChart => ({
  type: 'pie',
  x: 'app',
  y: ['findings'],
  series: null,
  ...patch,
});

const draw = (value: ApiReportChart, rows: ApiReportRow[] = ROWS) =>
  render(<CardChart chart={value} rows={rows} columns={COLUMNS} />);

describe('CardChart pie, donut and heatmap', () => {
  it('draws a pie with a slice per category, largest first, and a share on each', () => {
    const { container } = draw(
      chart({ type: 'pie' }),
      APPS.map((app, i) => ({ app, findings: i + 1 }))
    );

    const slices = container.querySelectorAll(
      '[data-test-chart-radial="pie"] svg g[data-test-chart-category]'
    );

    expect(slices).toHaveLength(5);
    expect(slices[0]).toHaveAttribute('data-test-chart-category', 'e');

    expect(container.querySelector('svg')).toHaveAttribute(
      'height',
      String(Math.min(180, CARD_CHART_HEIGHT - 16))
    );

    expect(container.querySelector('[data-test-chart-slices]')).toHaveTextContent('33%');
  });

  it("groups past Luna's max_slices into Other, and puts the total in a donut's hole", () => {
    const rows = APPS.map((app, i) => ({ app, findings: i + 1 }));
    const { container } = draw(chart({ type: 'donut', max_slices: 2 }), rows);

    expect(container.querySelectorAll('g[data-test-chart-category]')).toHaveLength(3);
    expect(container.querySelector('[data-test-chart-slices]')).toHaveTextContent('Other');
    expect(container).toHaveTextContent('15');
  });

  it('shows a slice’s tooltip on focus', async () => {
    const { container } = draw(
      chart({ type: 'pie' }),
      APPS.map((app, i) => ({ app, findings: i + 1 }))
    );

    await userEvent.tab();

    expect(container.querySelector('g[data-test-chart-category]')).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('e');
  });

  it('draws a heatmap with a cell per series and category, shaded by value, and a key', () => {
    const { container } = draw(chart({ type: 'heatmap', series: 'severity' }));
    const cells = container.querySelectorAll('[data-test-heatmap-cell]');

    expect(cells).toHaveLength(10);
    expect(container.querySelector('[data-test-heatmap-key]')).toBeInTheDocument();

    const step = (key: string) =>
      Number(
        container
          .querySelector(`[data-test-heatmap-cell="${key}"]`)
          ?.getAttribute('data-test-heatmap-step')
      );

    expect(step('High|e')).toBeGreaterThan(step('Low|a'));
  });

  it('draws bars with a line over them for two measures', () => {
    const columns = [
      ...COLUMNS,
      { field: 'apps', label: 'Apps', type: 'number', is_default: true },
    ];

    const rows = APPS.map((app, i) => ({ app, findings: i + 1, apps: (i + 1) * 100 }));

    const { container } = render(
      <CardChart
        chart={chart({ type: 'bar_line', y: ['findings', 'apps'] })}
        rows={rows}
        columns={columns}
      />
    );

    expect(container.querySelector('[data-test-chart-line="apps"]')).toBeInTheDocument();
    expect(container.querySelector('[data-test-chart-line="findings"]')).not.toBeInTheDocument();
  });

  it('draws an area with a fill under its line', () => {
    const rows = APPS.map((app, i) => ({ app, findings: i + 1 }));
    const { container } = draw(chart({ type: 'area' }), rows);

    expect(container.querySelector('[data-test-chart-area="findings"]')).toBeInTheDocument();
    expect(within(container).queryByText('Nothing to chart yet')).not.toBeInTheDocument();
  });
});

describe('CardChart figures and nothing to draw', () => {
  it('shows a number chart as a figure for each measure, not a drawing', () => {
    const { container } = draw(chart({ type: 'number', x: null, y: ['findings'] }));

    expect(container.querySelector('[data-test-figure="findings"]')).toBeInTheDocument();
    expect(container.querySelector('svg[height]')).not.toBeInTheDocument();
  });

  it('says there is nothing to chart when no row has a value', () => {
    const { container } = draw(chart({ type: 'bar' }), []);

    expect(within(container).getByText('Nothing to chart yet')).toBeInTheDocument();
  });
});
