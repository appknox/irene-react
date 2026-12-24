import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { faker } from '@faker-js/faker';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

import { CardChart } from '@/features/reports/components/chat/card-chart';
import { readsDark } from '@/features/reports/utils/chart/chart-model';
import { HEAT_STEPS } from '@/features/reports/utils/chart/chart-styles';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: true },
  { field: 'month', label: 'Month', type: 'string', is_default: true },
  { field: 'severity', label: 'Severity', type: 'string', is_default: true },
  { field: 'findings', label: 'Findings', type: 'number', is_default: true },
  { field: 'builds', label: 'Builds', type: 'number', is_default: true },
];

const chart = (patch: Partial<ApiReportChart>): ApiReportChart => ({
  type: 'bar',
  x: 'app',
  y: ['findings'],
  series: null,
  ...patch,
});

const names = (count: number) =>
  Array.from({ length: count }, (_, at) => `${faker.string.alpha(6)}-${at}`);

const draw = (value: ApiReportChart, rows: ApiReportRow[]) =>
  render(<CardChart chart={value} rows={rows} columns={COLUMNS} />);

describe('ranking: a horizontal bar of one measure', () => {
  const apps = names(5);

  const rows = apps.map((app, at) => ({
    app,
    platform: at % 2 ? 'iOS' : 'Android',
    findings: faker.number.int({ min: 5 * (5 - at), max: 5 * (5 - at) + 4 }),
  }));

  it('numbers the rows, marks each platform with a dot, draws a track and writes the value at the tip', () => {
    const { container } = draw(chart({ type: 'horizontal_bar' }), rows);
    const ranks = [...container.querySelectorAll('[data-test-chart-rank]')];

    expect(ranks.map((rank) => rank.textContent)).toEqual(apps.map((app, at) => `${at + 1}${app}`));

    const dots = [...container.querySelectorAll('[data-test-chart-rank] circle')];

    expect(dots.map((dot) => dot.getAttribute('fill'))).toEqual(
      rows.map((row) => (row.platform === 'iOS' ? 'var(--color-ios)' : 'var(--color-android)'))
    );

    expect(container.querySelectorAll('rect[rx="4"][height="18"]')).toHaveLength(apps.length);

    const first = rows[0];

    expect(
      within(container.querySelector('[data-test-chart-category]') as HTMLElement).getByText(
        String(first?.findings)
      )
    ).toBeInTheDocument();
  });

  it('draws no value axis, since every bar says its value', () => {
    const { container } = draw(chart({ type: 'horizontal_bar' }), rows);

    expect(container.querySelectorAll('line')).toHaveLength(0);
  });
});

describe('line chart', () => {
  const months = names(6);

  const ordered = months.flatMap((month) =>
    ['Android', 'iOS'].map((platform) => ({
      month,
      platform,
      findings: faker.number.int({ min: 1, max: 200 }),
    }))
  );

  it('draws a crosshair and a dot on each series at the hovered period', () => {
    const { container } = draw(chart({ type: 'line', x: 'month', series: 'platform' }), ordered);

    expect(container.querySelector('[data-test-chart-crosshair]')).not.toBeInTheDocument();

    const category = container.querySelector('[data-test-chart-category] rect.hit');

    fireEvent.mouseMove(category as Element, { clientX: 10, clientY: 10 });

    expect(container.querySelector('[data-test-chart-crosshair]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-test-chart-hover-dot]')).toHaveLength(2);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('writes the latest value and the name at the end of a line when the ends are apart', () => {
    const rows = months.map((month, at) => ({ month, findings: 10 + at * 10 }));
    const { container } = draw(chart({ type: 'line', x: 'month' }), rows);
    const label = container.querySelector('[data-test-chart-end-label]');

    expect(label).toHaveTextContent(String(rows[rows.length - 1]?.findings));
    expect(label).toHaveTextContent('Findings');
  });

  it('leaves the end labels to the legend when two lines end together', () => {
    const rows = months.flatMap((month) =>
      ['Android', 'iOS'].map((platform) => ({ month, platform, findings: 40 }))
    );

    const { container } = draw(chart({ type: 'line', x: 'month', series: 'platform' }), rows);

    expect(container.querySelector('[data-test-chart-end-label]')).not.toBeInTheDocument();
  });
});

describe('bar and line', () => {
  it('draws two aligned panels, columns above a line, each with its own title', () => {
    const months = names(4);

    const rows = months.map((month) => ({
      month,
      findings: faker.number.int({ min: 1, max: 50 }),
      builds: faker.number.int({ min: 100, max: 900 }),
    }));

    const { container } = draw(
      chart({ type: 'bar_line', x: 'month', y: ['findings', 'builds'] }),
      rows
    );

    const panels = container.querySelectorAll('[data-test-chart-panel]');

    expect([...panels].map((panel) => panel.getAttribute('data-test-chart-panel'))).toEqual([
      'bars',
      'line',
    ]);

    expect(panels[0]).toHaveTextContent('Findings');
    expect(panels[1]).toHaveTextContent('Builds');
    expect(container.querySelectorAll('[data-test-chart-line="builds"]')).toHaveLength(1);
  });
});

describe('donut', () => {
  it('lists every part with its swatch, count and share, and writes the total in the hole', () => {
    const parts = names(4).map((app) => ({ app, findings: faker.number.int({ min: 1, max: 90 }) }));
    const total = parts.reduce((sum, part) => sum + part.findings, 0);
    const { container } = draw(chart({ type: 'donut' }), parts);
    const list = container.querySelector('[data-test-chart-slices]') as HTMLElement;
    const entries = within(list).getAllByRole('listitem');

    expect(entries).toHaveLength(parts.length);

    parts.forEach((part) => {
      const entry = entries.find((candidate) => candidate.textContent?.includes(part.app));

      expect(entry).toHaveTextContent(String(part.findings));
      expect(entry).toHaveTextContent(`${Math.round((part.findings / total) * 100)}%`);
    });

    expect(container.querySelector('svg')).toHaveTextContent(String(total));
    expect(container.querySelector('svg')).toHaveTextContent('findings');
    expect(container.querySelectorAll('svg text')).toHaveLength(2);
  });

  it('folds everything past five parts into Other', () => {
    const parts = names(9).map((app) => ({ app, findings: faker.number.int({ min: 1, max: 90 }) }));
    const { container } = draw(chart({ type: 'donut' }), parts);

    expect(container.querySelectorAll('[data-test-chart-slices] li')).toHaveLength(6);

    expect(container.querySelector('[data-test-chart-slices]')).toHaveTextContent(
      akMT('reportModule.view.chartOther')
    );
  });
});

describe('heatmap', () => {
  const apps = names(3);

  const rows = apps.flatMap((app) =>
    ['High', 'Low'].map((severity) => ({
      app,
      severity,
      findings: severity === 'Low' && app === apps[0] ? 0 : faker.number.int({ min: 1, max: 40 }),
    }))
  );

  it('leaves a zero cell blank with an en dash and gives the others a ramp step', () => {
    const { container } = draw(chart({ type: 'heatmap', series: 'severity' }), rows);
    const blank = container.querySelector(`[data-test-heatmap-cell="Low|${apps[0]}"]`);

    expect(blank).toHaveAttribute('data-test-heatmap-step', 'blank');
    expect(blank).toHaveTextContent('–');

    const filled = container.querySelector(`[data-test-heatmap-cell="High|${apps[1]}"]`);

    expect(filled?.getAttribute('data-test-heatmap-step')).toMatch(/^[0-6]$/);
    expect(filled?.querySelector('rect')).toHaveAttribute('rx', '4');
  });

  it('shows a scale of the ramp from 0 to the largest value', () => {
    const { container } = draw(chart({ type: 'heatmap', series: 'severity' }), rows);
    const key = container.querySelector('[data-test-heatmap-key]');
    const largest = Math.max(...rows.map((row) => row.findings));

    expect(key?.querySelectorAll('rect')).toHaveLength(HEAT_STEPS.length);
    expect(key).toHaveTextContent(`0${largest}`);
  });

  it('writes its value in the ink each ramp step needs, as theme.css colours measure', () => {
    const css = readFileSync(resolve(process.cwd(), '../../packages/ui/styles/theme.css'), 'utf8');

    HEAT_STEPS.forEach((step) => {
      const token = /var\((--[\w-]+)\)/.exec(step.color)?.[1] ?? '';
      const hex = new RegExp(`${token}:\\s*(#[0-9a-f]{6})`, 'i').exec(css)?.[1];

      expect(readsDark(hex)).toBe(step.dark);
    });
  });
});
