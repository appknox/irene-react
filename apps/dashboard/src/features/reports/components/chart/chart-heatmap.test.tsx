import { faker } from '@faker-js/faker';
import { fireEvent, render, screen } from '@testing-library/react';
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

const draw = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}, height?: number) => {
  const settings = buildChartSettings({ type: 'heatmap', sort: 'report', ...patch });

  return render(
    <ChartSvg model={buildChartModel(dataset, settings)} settings={settings} height={height} />
  );
};

const series = [buildDatasetSeries(), buildDatasetSeries()];
const [high, low] = series;

const cell = (container: HTMLElement, key: string | undefined, label: string | undefined) =>
  container.querySelector(`[data-test-heatmap-cell="${key}|${label}"]`) as HTMLElement;

describe('heatmap cells', () => {
  const items = [
    buildDatasetItem(series, { sub: 'Android' }),
    buildDatasetItem(series, { values: { [high?.key ?? '']: 12 } }),
  ];

  const dataset = buildDataset({ series, items });

  it('names each cell with its series, category, platform and value for screen readers', () => {
    const { container } = draw(dataset);
    const first = items[0];
    const value = first?.values[high?.key ?? ''];

    expect(cell(container, high?.key, first?.label)).toHaveAttribute(
      'aria-label',
      `${high?.label}, ${first?.label} Android: ${value}`
    );
  });

  it('leaves a cell with no value blank', () => {
    const { container } = draw(dataset);
    const blank = cell(container, low?.key, items[1]?.label);

    expect(blank).toHaveAttribute('data-test-heatmap-step', 'blank');
    expect(blank).toHaveAttribute('aria-label', `${low?.label}, ${items[1]?.label}: 0`);
  });

  it('opens the card for the pointed-at cell with its value and fades the others', () => {
    const { container } = draw(dataset);
    const first = items[0];
    const pointed = cell(container, high?.key, first?.label);

    fireEvent.mouseMove(pointed, { clientX: 30, clientY: 40 });

    const card = screen.getByRole('tooltip');

    expect(card).toHaveTextContent(`${first?.label} Android`);
    expect(card).toHaveTextContent(`${high?.label}${first?.values[high?.key ?? '']}`);
    expect(pointed).toHaveStyle({ opacity: '1' });
    expect(cell(container, low?.key, first?.label)).toHaveStyle({ opacity: '0.55' });

    fireEvent.mouseLeave(pointed);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens the card for the cell the keyboard reaches and closes it when focus leaves', () => {
    const { container } = draw(dataset);
    const second = items[1];
    const focused = cell(container, low?.key, second?.label);

    fireEvent.focus(focused);

    expect(screen.getByRole('tooltip')).toHaveTextContent(`${second?.label}${low?.label}0`);

    fireEvent.blur(focused);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('writes no values in the cells when Values is off', () => {
    const { container } = draw(dataset, { values: 'off' });

    expect(cell(container, high?.key, items[0]?.label).querySelector('text')).toBeNull();
  });
});

describe('heatmap layout', () => {
  it('writes the category names across, centred over wide cells', () => {
    const items = Array.from({ length: 3 }, () => buildDatasetItem(series));
    const { container } = draw(buildDataset({ series, items }));
    const heads = [...container.querySelectorAll('svg > text')];

    expect(heads).toHaveLength(items.length);
    heads.forEach((head) => expect(head).toHaveAttribute('text-anchor', 'middle'));
    expect(heads[0]).not.toHaveAttribute('transform');
  });

  it('slants the category names when the cells are narrow, and cuts them to 14 characters', () => {
    const items = Array.from({ length: 12 }, () =>
      buildDatasetItem(series, { label: faker.string.alpha(24) })
    );

    const { container } = draw(buildDataset({ series, items }), { top: 'all' });
    const heads = [...container.querySelectorAll('svg > text')];

    expect(heads).toHaveLength(items.length);
    expect(heads[0]).toHaveAttribute('text-anchor', 'start');
    expect(heads[0]?.getAttribute('transform')).toMatch(/^rotate\(-35 /);
    expect(heads[0]?.textContent).toHaveLength(14);
  });

  it('draws rows 30px tall on the page and fits them into a chat card', () => {
    const many = Array.from({ length: 12 }, () => buildDatasetSeries());
    const items = Array.from({ length: 2 }, () => buildDatasetItem(many));
    const dataset = buildDataset({ series: many, items });
    const page = draw(dataset);
    const card = draw(dataset, {}, 250);

    expect(page.container.querySelector('svg')).toHaveAttribute(
      'height',
      String(40 + 12 * 30 + 34)
    );

    expect(card.container.querySelector('svg')).toHaveAttribute(
      'height',
      String(40 + 12 * 18 + 34)
    );
  });
});
