import { faker } from '@faker-js/faker';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ApiReportChart, ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { ChartFigures } from './chart-figure-tiles';

const label = faker.commerce.productName();

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'total', label, type: 'number', is_default: true },
  { field: 'score', label: 'Health score', type: 'number', is_default: true },
];

const CHART: ApiReportChart = { type: 'number', x: null, y: ['total'], series: null };

const draw = (
  current: number,
  previous: number | null | undefined,
  good: 'up' | 'down' | null = 'down'
) =>
  render(
    <ChartFigures
      chart={CHART}
      rows={[{ total: current }]}
      columns={COLUMNS}
      previous={previous === undefined ? undefined : { total: previous }}
      compare={{ label: 'vs previous build', good: { total: good } }}
    />
  );

const chip = (container: HTMLElement) => container.querySelector('[data-test-figure-delta]');

describe('number tiles', () => {
  it('shows the label above the value, and no chip without a previous build', () => {
    const value = faker.number.int({ min: 10, max: 900 });
    const { container } = draw(value, undefined);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(String(value))).toHaveClass('proportional-nums', 'font-semibold');
    expect(chip(container)).not.toBeInTheDocument();
  });

  it('writes a large total with thousands separators', () => {
    draw(24194, undefined);

    expect(screen.getByText((24194).toLocaleString())).toBeInTheDocument();
  });

  it('shows a rise in a count of findings as bad: an up arrow on the danger surface, with the change and its share', () => {
    const previous = faker.number.int({ min: 20, max: 40 });
    const rise = faker.number.int({ min: 1, max: 9 });
    const { container } = draw(previous + rise, previous);

    expect(chip(container)).toHaveAttribute('data-test-figure-delta', 'up');
    expect(chip(container)).toHaveAttribute('data-test-figure-delta-tone', 'bad');
    expect(chip(container)).toHaveClass('bg-danger-surface');
    expect(chip(container)).toHaveTextContent(`${rise} (${Math.round((rise / previous) * 100)}%)`);
    expect(chip(container)?.querySelector('svg, [data-icon]')).toBeTruthy();
    expect(screen.getByText('vs previous build')).toBeInTheDocument();
  });

  it('shows a fall in that count as good, on the success surface with a down arrow', () => {
    const current = faker.number.int({ min: 20, max: 40 });
    const fall = faker.number.int({ min: 1, max: 9 });
    const { container } = draw(current, current + fall);

    expect(chip(container)).toHaveAttribute('data-test-figure-delta', 'down');
    expect(chip(container)).toHaveAttribute('data-test-figure-delta-tone', 'good');
    expect(chip(container)).toHaveClass('bg-success-surface');
  });

  it('reads a rise as good when Luna says up is good', () => {
    const { container } = draw(50, 40, 'up');

    expect(chip(container)).toHaveAttribute('data-test-figure-delta-tone', 'good');
  });

  it('stays neutral grey when Luna names no good direction', () => {
    const { container } = draw(50, 40, null);

    expect(chip(container)).toHaveAttribute('data-test-figure-delta-tone', 'neutral');
    expect(chip(container)).toHaveClass('bg-neutral-100');
  });

  it('says No change with a flat chip when the total did not move', () => {
    const value = faker.number.int({ min: 5, max: 90 });
    const { container } = draw(value, value);

    expect(chip(container)).toHaveAttribute('data-test-figure-delta', 'flat');
    expect(chip(container)).toHaveAttribute('data-test-figure-delta-tone', 'neutral');
    expect(chip(container)).toHaveTextContent('No change');
  });

  it('gives a total with a previous value of zero its change without a percentage', () => {
    const { container } = draw(7, 0);

    expect(chip(container)).toHaveTextContent(/^7$/);
  });

  it('lays several totals in a responsive row of equal tiles, and a single total as a wide hero', () => {
    const several = render(
      <ChartFigures
        chart={{ ...CHART, y: ['total', 'score'] }}
        rows={[{ total: 1, score: 2 }]}
        columns={COLUMNS}
      />
    );

    expect(several.container.querySelector('[data-test-report-figures]')).toHaveClass(
      'grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]'
    );

    const hero = draw(3, undefined);

    expect(hero.container.querySelector('[data-test-report-figures]')).toHaveClass('grid-cols-1');
  });

  it('draws a sparkline and compares with the period before when the rows run over periods', () => {
    const rows = [4, 9, 6].map((total) => ({ total, month: faker.date.month() }));

    const { container } = render(
      <ChartFigures chart={{ ...CHART, x: 'month' }} rows={rows} columns={COLUMNS} />
    );

    expect(container.querySelector('[data-test-figure-sparkline]')).toBeInTheDocument();
    expect(chip(container)).toHaveAttribute('data-test-figure-delta', 'down');
  });

  it('names a measure the columns do not list by its field, and shows a value that is not a number as is', () => {
    const field = faker.string.alpha(8);
    const value = faker.lorem.word();

    render(
      <ChartFigures
        chart={{ ...CHART, y: [field] }}
        rows={[{ [field]: value }]}
        columns={COLUMNS}
      />
    );

    expect(screen.getByText(field)).toBeInTheDocument();
    expect(screen.getByText(value)).toBeInTheDocument();
  });

  it('draws a flat sparkline for a measure that did not move, and reads a missing period as zero', () => {
    const total = faker.number.int({ min: 1, max: 90 });
    const rows = [{ total }, { total }, { total: 'n/a' }, { total: 0 }];

    const flat = render(
      <ChartFigures chart={{ ...CHART, x: 'month' }} rows={rows.slice(0, 2)} columns={COLUMNS} />
    );

    expect(flat.container.querySelector('[data-test-figure-sparkline] path')).toHaveAttribute(
      'd',
      'M0,29 L120,29'
    );

    const gap = render(
      <ChartFigures chart={{ ...CHART, x: 'month' }} rows={rows.slice(1)} columns={COLUMNS} />
    );

    expect(chip(gap.container)).toHaveAttribute('data-test-figure-delta', 'flat');
  });
});
