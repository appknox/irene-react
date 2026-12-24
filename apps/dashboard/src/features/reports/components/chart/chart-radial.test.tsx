import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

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

const draw = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}) => {
  const settings = buildChartSettings({ type: 'donut', ...patch });

  return render(<ChartSvg model={buildChartModel(dataset, settings)} settings={settings} />);
};

const series = buildDatasetSeries();

describe('pie and donut', () => {
  it('draws a lone part as a whole ring with no gaps, and counts it as the total without a value title', () => {
    const item = buildDatasetItem([series]);
    const { container } = draw(buildDataset({ series: [series], items: [item], yTitle: '' }));
    const ring = container.querySelector('svg path');

    expect(ring).toHaveAttribute('stroke-width', '0');
    expect(container.querySelector('svg')).toHaveTextContent(String(item.values[series.key]));

    expect(container.querySelector('svg')).toHaveTextContent(akMT('reportModule.view.chartTotal'));
  });

  it('opens the card for the slice the keyboard reaches and fades the others', () => {
    const items = Array.from({ length: 3 }, (_, at) =>
      buildDatasetItem([series], { values: { [series.key]: 30 - at * 10 } })
    );

    const { container } = draw(buildDataset({ series: [series], items }), { type: 'pie' });
    const first = container.querySelector(`[data-test-chart-category="${items[0]?.label}"]`);

    fireEvent.focus(first as Element);

    const card = screen.getByRole('tooltip');

    expect(card).toHaveTextContent(`${items[0]?.label}${series.label}3050%`);

    expect(container.querySelector(`[data-test-chart-category="${items[1]?.label}"]`)).toHaveStyle({
      opacity: '0.55',
    });

    fireEvent.blur(first as Element);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens the card from the list beside the ring, and closes it when the pointer leaves', () => {
    const items = Array.from({ length: 2 }, () => buildDatasetItem([series]));
    const { container } = draw(buildDataset({ series: [series], items }));
    const [entry] = container.querySelectorAll('[data-test-chart-slices] li');

    fireEvent.mouseEnter(entry as Element);

    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.mouseLeave(entry as Element);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens the card for the slice under the pointer', () => {
    const items = Array.from({ length: 2 }, () => buildDatasetItem([series]));
    const { container } = draw(buildDataset({ series: [series], items }));
    const slice = container.querySelector(`[data-test-chart-category="${items[1]?.label}"]`);

    fireEvent.mouseMove(slice as Element, { clientX: 10, clientY: 10 });

    expect(screen.getByRole('tooltip')).toHaveTextContent(items[1]?.label ?? '');

    fireEvent.mouseLeave(slice as Element);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
