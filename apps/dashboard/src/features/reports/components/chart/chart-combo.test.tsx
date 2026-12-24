import { faker } from '@faker-js/faker';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildChartSettings,
  buildDataset,
  buildDatasetItem,
  buildDatasetSeries,
} from '@tests/factories/chart';

import { buildChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartDataset } from '@/features/reports/utils/chart/chart-dataset';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ChartSvg } from './chart-svg';

const bars = buildDatasetSeries();
const line = buildDatasetSeries();

const months = (count: number, sub = '') =>
  Array.from({ length: count }, () =>
    buildDatasetItem([bars, line], {
      sub,
      values: {
        [bars.key]: faker.number.int({ min: 1, max: 40 }),
        [line.key]: faker.number.int({ min: 100, max: 900 }),
      },
    })
  );

const draw = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}, height?: number) => {
  const settings = buildChartSettings({ type: 'bar_line', ...patch });

  return render(
    <ChartSvg model={buildChartModel(dataset, settings)} settings={settings} height={height} />
  );
};

const panel = (container: HTMLElement, name: 'bars' | 'line') =>
  container.querySelector(`[data-test-chart-panel="${name}"]`) as HTMLElement;

describe('bar and line panels', () => {
  const items = months(4, 'iOS');
  const dataset = buildDataset({ ordered: true, series: [bars, line], items });

  it('writes each column its value and the line its latest value, with the platform under each period', () => {
    const { container } = draw(dataset);
    const last = items[items.length - 1];

    items.forEach((item) => {
      expect(
        within(panel(container, 'bars')).getAllByText(String(item.values[bars.key])).length
      ).toBeGreaterThan(0);
    });

    expect(
      within(panel(container, 'line')).getAllByText(String(last?.values[line.key])).length
    ).toBeGreaterThan(0);

    expect(container.querySelectorAll('tspan')).toHaveLength(items.length);
    expect(screen.getByText(dataset.xTitle)).toBeInTheDocument();
  });

  it('crosses the line panel at the hovered period, fades the other columns and opens the tooltip', () => {
    const { container } = draw(dataset);
    const hovered = items[2];
    const group = container.querySelector(`[data-test-chart-category="${hovered?.label}"]`);

    fireEvent.mouseMove(group?.querySelector('rect') as Element, { clientX: 20, clientY: 20 });

    expect(container.querySelector('[data-test-chart-crosshair]')).toBeInTheDocument();

    expect(
      container.querySelector(`[data-test-chart-hover-dot="${line.key}"]`)
    ).toBeInTheDocument();

    const tooltip = screen.getByRole('tooltip');

    expect(tooltip).toHaveTextContent(`${hovered?.label}iOS`);
    expect(tooltip).toHaveTextContent(`${bars.label}${hovered?.values[bars.key]}`);

    const columns = [...panel(container, 'bars').querySelectorAll('g[style]')];

    expect(columns.filter((column) => column.getAttribute('style')?.includes('0.55'))).toHaveLength(
      items.length - 1
    );

    fireEvent.mouseLeave(group?.querySelector('rect') as Element);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens the tooltip for a period the keyboard reaches and closes it when focus moves on', () => {
    const { container } = draw(dataset);
    const group = container.querySelector(`[data-test-chart-category="${items[0]?.label}"]`);

    fireEvent.focus(group as Element);

    expect(screen.getByRole('tooltip')).toHaveTextContent(items[0]?.label ?? '');

    fireEvent.blur(group as Element);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('writes no values, gridlines, ticks or period names when Customize turns them off', () => {
    const { container } = draw(dataset, {
      values: 'off',
      grid: false,
      showYLabels: false,
      showXLabels: false,
    });

    expect(container.querySelectorAll('line')).toHaveLength(0);
    expect(container.querySelectorAll('svg text')).toHaveLength(3);
    expect(container.querySelector('svg')).toHaveTextContent(`${bars.label}${line.label}`);
  });

  it('keeps only the zero and top ticks when a panel is short', () => {
    const settings = buildChartSettings({ type: 'bar_line' });
    const model = buildChartModel(dataset, settings);
    const { container } = draw(dataset, {}, 150);

    expect(panel(container, 'bars').querySelectorAll('line')).toHaveLength(2);
    const top = model.fmtAxis(model.ticks[model.ticks.length - 1] ?? 0);

    expect(
      within(panel(container, 'bars'))
        .getAllByText(top)
        .some((text) => text.getAttribute('text-anchor') === 'end')
    ).toBe(true);
  });
});

describe('a bar and line chart with a series hidden', () => {
  const items = months(3);
  const dataset = buildDataset({ ordered: true, series: [bars, line], items, xTitle: '' });

  it('gives the whole height to the line when the bars are hidden', () => {
    const { container } = draw(dataset, { hidden: [bars.key] });

    expect(panel(container, 'bars')).toBeNull();
    expect(panel(container, 'line')).toHaveTextContent(line.label);
    expect(container.querySelectorAll('tspan')).toHaveLength(0);
  });

  it('gives the whole height to the columns when the line is hidden', () => {
    const { container } = draw(dataset, { hidden: [line.key] });

    expect(panel(container, 'line')).toBeNull();
    expect(panel(container, 'bars')).toHaveTextContent(bars.label);
  });

  it('draws a period with no values as an empty column and the line at zero', () => {
    const empty = buildDatasetItem([bars, line], { values: {} });

    const { container } = draw(
      buildDataset({ ordered: true, series: [bars, line], items: [...items, empty] })
    );

    const group = container.querySelector(`[data-test-chart-category="${empty.label}"]`);

    expect(group).toHaveAttribute('aria-label', `${empty.label}: 0 ${bars.label}, 0 ${line.label}`);
    expect(within(panel(container, 'line')).getAllByText('0').length).toBeGreaterThan(0);
  });

  it('writes no column values when the periods are too narrow for them', () => {
    const crowded = buildDataset({ ordered: true, series: [bars, line], items: months(30) });
    const { container } = draw(crowded, { hidden: [line.key] });

    expect(panel(container, 'bars').querySelectorAll('text[text-anchor="middle"]')).toHaveLength(0);
  });
});
