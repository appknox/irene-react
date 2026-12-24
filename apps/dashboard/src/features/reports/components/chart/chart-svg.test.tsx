import { faker } from '@faker-js/faker';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import {
  buildChartSettings,
  buildDataset,
  buildDatasetItem,
  buildDatasetSeries,
} from '@tests/factories/chart';

import { buildChartModel } from '@/features/reports/utils/chart/chart-model';
import type { ChartDataset, ChartSeries } from '@/features/reports/utils/chart/chart-dataset';
import type { ChartSettings } from '@/features/reports/utils/chart/chart-settings';

import { ChartSvg } from './chart-svg';

const draw = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}, height?: number) => {
  const settings = buildChartSettings(patch);

  return render(
    <ChartSvg model={buildChartModel(dataset, settings)} settings={settings} height={height} />
  );
};

const category = (container: HTMLElement, label: string) =>
  container.querySelector(`[data-test-chart-category="${label}"]`) as HTMLElement;

const hit = (container: HTMLElement, label: string) =>
  category(container, label).querySelector('rect.hit') as Element;

/** Two series with fixed values per category, so shares and totals are known. */
const twoSeries = (count: number, values: (at: number) => [number, number]) => {
  const series: ChartSeries[] = [buildDatasetSeries(), buildDatasetSeries({ darkText: true })];
  const [first, second] = series.map((entry) => entry.key);

  const items = Array.from({ length: count }, (_, at) => {
    const [a, b] = values(at);

    return buildDatasetItem(series, { values: { [first ?? '']: a, [second ?? '']: b } });
  });

  return { series, items, dataset: buildDataset({ series, items }) };
};

describe('a ranking', () => {
  const series = buildDatasetSeries();
  const extra = faker.word.noun();

  const items = Array.from({ length: 10 }, (_, at) =>
    buildDatasetItem([series], {
      values: { [series.key]: 100 - at * 5 },
      sub: at % 2 ? `iOS · ${extra}` : '',
      platform: at % 2 ? 'ios' : undefined,
    })
  );

  const dataset = buildDataset({ series: [series], items });

  it('drops the place numbers when Customize turns them off, moving the dot and name into their room', () => {
    const { container } = draw(dataset, { ranks: false, sort: 'report' });
    const second = category(container, items[1]?.label ?? '');

    expect(container.querySelector('[data-test-chart-rank]')).not.toBeInTheDocument();
    expect(second.querySelector('circle')).toHaveAttribute('cx', '4');
    expect(second).not.toHaveTextContent(/^2/);
  });

  it('drops the platform from the name, which the dot already says, and keeps the rest', () => {
    const { container } = draw(dataset, { sort: 'report' });
    const second = category(container, items[1]?.label ?? '');

    expect(second.querySelector('[data-test-chart-rank]')).toHaveTextContent(`· ${extra}`);
    expect(second.querySelector('[data-test-chart-rank]')).not.toHaveTextContent('iOS');
    expect(category(container, items[0]?.label ?? '').querySelector('tspan')).toBeNull();
  });
});

describe('lying stacked bars', () => {
  const { series, items, dataset } = twoSeries(12, (at) => [20 + at, 10]);
  const platformed = items.map((item, at) => ({ ...item, sub: at % 2 ? 'Android' : '' }));

  it('names each category with its platform beside the bar, and writes its total at the tip', () => {
    const { container } = draw({ ...dataset, items: platformed }, { sort: 'report' });
    const second = category(container, items[1]?.label ?? '');

    expect(second.querySelector('tspan')).toHaveTextContent('· Android');
    expect(second).toHaveTextContent(String((items[1]?.values[series[0]?.key ?? ''] ?? 0) + 10));
  });

  it('draws the goal as a dashed line across the bars, labelled above the plot', () => {
    const goal = faker.number.int({ min: 5, max: 25 });
    const { container } = draw(dataset, { goalOn: true, goalValue: goal });

    expect(container.querySelector('line[stroke-dasharray="5 4"]')).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportModule.view.chartGoal', { value: String(goal) }))
    ).toHaveAttribute('text-anchor', 'middle');
  });

  it('writes the value title under the plot and drops the axis line when Customize hides it', () => {
    const { container } = draw(dataset, { showXAxis: false, grid: false, showYLabels: false });

    expect(screen.getByText(dataset.yTitle)).toHaveAttribute('text-anchor', 'middle');
    expect(container.querySelectorAll('line')).toHaveLength(0);
  });

  it('scrolls a long list inside the page, and not inside a chat card', () => {
    const long = twoSeries(24, () => [3, 4]).dataset;
    const page = draw(long, { top: 'all' });
    const card = draw(long, { top: 'all' }, 250);

    expect(page.container.firstElementChild).toHaveClass('overflow-y-auto');
    expect(card.container.firstElementChild).not.toHaveClass('overflow-y-auto');
  });
});

describe('standing stacked bars', () => {
  const { series, items, dataset } = twoSeries(4, () => [30, 20]);
  const [first, second] = series;
  const label = items[1]?.label ?? '';

  it('writes each segment its value in the ink its colour needs, and the platform under the name', () => {
    const { container } = draw({
      ...dataset,
      items: items.map((item) => ({ ...item, sub: 'iOS' })),
    });

    const values = [...category(container, label).querySelectorAll('text[font-size="12"]')];

    expect(values.map((value) => value.getAttribute('fill'))).toEqual([
      'var(--color-white)',
      'var(--color-foreground)',
    ]);

    expect(category(container, label).querySelector('tspan')).toHaveTextContent('iOS');
  });

  it('draws the lower segment square and only the top one rounded', () => {
    const { container } = draw(dataset);
    const bars = category(container, label);

    expect(bars.querySelector(`rect[fill="${first?.color}"]`)).toBeInTheDocument();
    expect(bars.querySelector(`path[fill="${second?.color}"]`)).toBeInTheDocument();
  });

  it('opens the tooltip with each value, its share and the total, and fades the other bars', () => {
    const { container } = draw(dataset);

    fireEvent.mouseMove(hit(container, label), { clientX: 40, clientY: 30 });

    const tooltip = screen.getByRole('tooltip');

    expect(tooltip).toHaveTextContent(label);
    expect(within(tooltip).getAllByRole('listitem')[0]).toHaveTextContent(`${first?.label}3060%`);
    expect(within(tooltip).getAllByRole('listitem')[1]).toHaveTextContent(`${second?.label}2040%`);
    expect(tooltip).toHaveTextContent(`${akMT('reportModule.view.chartTotal')}50`);
    expect(category(container, items[0]?.label ?? '')).toHaveStyle({ opacity: '0.55' });
    expect(category(container, label)).toHaveStyle({ opacity: '1' });
    expect(hit(container, label)).toHaveAttribute('fill', 'var(--color-neutral-50)');

    fireEvent.mouseLeave(hit(container, label));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('gives a category with nothing in it a 0% share of each series in the tooltip', () => {
    const empty = buildDatasetItem(series, { values: {} });
    const { container } = draw({ ...dataset, items: [...items, empty] }, { sort: 'report' });

    fireEvent.mouseMove(hit(container, empty.label), { clientX: 5, clientY: 5 });

    within(screen.getByRole('tooltip'))
      .getAllByRole('listitem')
      .forEach((entry) => expect(entry).toHaveTextContent(/00%$/));
  });

  it('opens the tooltip for the category the keyboard reaches and closes it when focus leaves', () => {
    const { container } = draw({
      ...dataset,
      items: items.map((item) => ({ ...item, sub: 'iOS' })),
    });

    fireEvent.focus(category(container, label));

    expect(screen.getByRole('tooltip')).toHaveTextContent(`${label}iOS`);

    fireEvent.blur(category(container, label));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('draws the goal across the columns, labelled at its right end', () => {
    const { container } = draw(dataset, { goalOn: true, goalValue: 40 });

    expect(container.querySelector('line[stroke-dasharray="5 4"]')).toBeInTheDocument();

    expect(screen.getByText(akMT('reportModule.view.chartGoal', { value: '40' }))).toHaveAttribute(
      'text-anchor',
      'end'
    );
  });

  it('draws neither axis nor ticks when Customize hides them', () => {
    const { container } = draw(dataset, { showXAxis: false, showYAxis: false, grid: false });

    expect(container.querySelectorAll('line')).toHaveLength(0);
    expect(screen.getByText(dataset.yTitle)).toBeInTheDocument();
  });
});

describe('grouped bars', () => {
  it('writes each standing bar its value above it', () => {
    const { series, items, dataset } = twoSeries(3, () => [12, 0]);
    const { container } = draw(dataset, { type: 'grouped' });
    const bars = category(container, items[0]?.label ?? '');

    expect(within(bars).getByText('12')).toHaveAttribute('text-anchor', 'middle');
    expect(bars.querySelectorAll('path')).toHaveLength(1);
    expect(bars.querySelector(`path[fill="${series[1]?.color}"]`)).not.toBeInTheDocument();
  });

  it('draws a bar with no value as nothing, and names its value 0', () => {
    const { series, items, dataset } = twoSeries(3, () => [5, 6]);
    const empty = buildDatasetItem(series, { values: {} });
    const { container } = draw({ ...dataset, items: [...items, empty] }, { type: 'grouped' });
    const group = category(container, empty.label);

    const zeros = series.map((entry) => `0 ${entry.label}`).join(', ');

    expect(group).toHaveAttribute('aria-label', `${empty.label}: ${zeros}`);

    expect(group.querySelectorAll('path')).toHaveLength(0);
  });

  it('writes each lying bar its value past its end, and keeps the others lit on hover', () => {
    const { items, dataset } = twoSeries(12, (at) => [at + 1, 7]);
    const { container } = draw(dataset, { type: 'grouped', sort: 'report' });
    const bars = category(container, items[3]?.label ?? '');

    expect(within(bars).getByText('4')).toHaveAttribute('text-anchor', 'start');

    fireEvent.mouseMove(hit(container, items[3]?.label ?? ''), { clientX: 5, clientY: 5 });

    const tooltip = screen.getByRole('tooltip');

    expect(tooltip).not.toHaveTextContent(akMT('reportModule.view.chartTotal'));
    expect(tooltip).not.toHaveTextContent('%');
  });
});

describe('lines and areas', () => {
  const months = (count: number, series: ChartSeries[], value: (at: number) => number) =>
    Array.from({ length: count }, (_, at) =>
      buildDatasetItem(series, {
        values: Object.fromEntries(series.map((entry) => [entry.key, value(at)])),
      })
    );

  it('fills under a lone area lightly and writes every value when Values asks for all', () => {
    const series = buildDatasetSeries();
    const items = months(4, [series], (at) => 10 + at);

    const { container } = draw(buildDataset({ ordered: true, series: [series], items }), {
      type: 'area',
      values: 'all',
    });

    expect(container.querySelector(`[data-test-chart-area="${series.key}"]`)).toHaveAttribute(
      'fill-opacity',
      '0.1'
    );

    items.forEach((item) => {
      expect(
        within(
          container.querySelector(`[data-test-chart-line="${series.key}"]`) as HTMLElement
        ).getAllByText(String(item.values[series.key])).length
      ).toBeGreaterThan(0);
    });
  });

  it('stacks several areas one on another, filled a little darker', () => {
    const series = [buildDatasetSeries(), buildDatasetSeries()];
    const items = months(4, series, () => 10);
    const { container } = draw(buildDataset({ ordered: true, series, items }), { type: 'area' });

    series.forEach((entry) => {
      expect(container.querySelector(`[data-test-chart-area="${entry.key}"]`)).toHaveAttribute(
        'fill-opacity',
        '0.2'
      );
    });
  });

  it('stacks the areas as shares of each period when 100% is on', () => {
    const series = [buildDatasetSeries(), buildDatasetSeries()];
    const items = months(3, series, (at) => at + 1);

    const { container } = draw(buildDataset({ ordered: true, series, items }), {
      type: 'area',
      stack100: true,
    });

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-test-chart-area]')).toHaveLength(2);
  });

  it('lays a period with nothing in it along the baseline of a 100% area', () => {
    const series = [buildDatasetSeries(), buildDatasetSeries()];
    const items = [...months(2, series, () => 5), buildDatasetItem(series, { values: {} })];

    const { container } = draw(buildDataset({ ordered: true, series, items }), {
      type: 'area',
      stack100: true,
    });

    const area = container.querySelector(`[data-test-chart-area="${series[0]?.key}"]`);

    expect(area?.getAttribute('d')).not.toContain('NaN');
    expect(container.querySelectorAll('[data-test-chart-area]')).toHaveLength(2);
  });

  it('draws a period with no value for a series at zero', () => {
    const series = buildDatasetSeries();
    const items = [...months(3, [series], () => 20), buildDatasetItem([series], { values: {} })];

    const { container } = draw(buildDataset({ ordered: true, series: [series], items }), {
      type: 'line',
      values: 'all',
    });

    const line = container.querySelector(`[data-test-chart-line="${series.key}"]`) as HTMLElement;

    expect(
      within(line)
        .getAllByText('0')
        .map((text) => text.tagName)
    ).toEqual(['text', 'tspan']);

    expect(container.querySelector('[data-test-chart-end-label]')).toHaveTextContent('0');
  });

  it('keeps every period lit while one is pointed at', () => {
    const series = buildDatasetSeries();
    const items = months(3, [series], (at) => at * 4 + 2);

    const { container } = draw(buildDataset({ ordered: true, series: [series], items }), {
      type: 'line',
    });

    fireEvent.mouseMove(hit(container, items[1]?.label ?? ''), { clientX: 5, clientY: 5 });

    expect(category(container, items[0]?.label ?? '')).toHaveStyle({ opacity: '1' });
    expect(hit(container, items[1]?.label ?? '')).toHaveAttribute('fill', 'transparent');
  });
});
