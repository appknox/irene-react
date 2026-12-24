import { faker } from '@faker-js/faker';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildDatasetSeries } from '@tests/factories/chart';

import { ChartEmpty, ChartLegend, HiddenSeriesNote } from './chart-parts';

const series = [buildDatasetSeries(), buildDatasetSeries(), buildDatasetSeries()];
const [first, second, third] = series;

const entry = (container: HTMLElement, key: string | undefined) =>
  container.querySelector(`[data-test-chart-legend-item="${key}"]`) as HTMLElement;

describe('ChartLegend', () => {
  it('strikes a hidden series through with a hollow swatch, and shows a missing total as 0', () => {
    const total = faker.number.int({ min: 1000, max: 9000 });

    const { container } = render(
      <ChartLegend
        series={series}
        hidden={[second?.key ?? '']}
        totals={{ [first?.key ?? '']: total }}
        onToggle={vi.fn()}
      />
    );

    const hidden = entry(container, second?.key);

    expect(hidden).toHaveAttribute('aria-pressed', 'false');
    expect(hidden).toHaveClass('text-neutral-600');
    expect(screen.getByText(second?.label ?? '')).toHaveClass('line-through');
    expect(hidden.querySelector('span')).toHaveStyle({ background: 'transparent' });
    expect(hidden).toHaveTextContent('0');
    expect(entry(container, first?.key)).toHaveTextContent(total.toLocaleString());
    expect(entry(container, first?.key)).toHaveAttribute('aria-pressed', 'true');
  });

  it('hides or shows a series when its entry is pressed', () => {
    const onToggle = vi.fn();

    const { container } = render(
      <ChartLegend series={series} hidden={[]} totals={{}} onToggle={onToggle} />
    );

    fireEvent.click(entry(container, third?.key));

    expect(onToggle).toHaveBeenCalledWith(third?.key);
  });

  it('keeps the last series shown from being hidden', () => {
    const { container } = render(
      <ChartLegend
        series={series}
        hidden={[first?.key ?? '', second?.key ?? '']}
        totals={{}}
        onToggle={vi.fn()}
      />
    );

    expect(entry(container, third?.key)).toBeDisabled();
    expect(entry(container, first?.key)).toBeEnabled();
  });
});

describe('HiddenSeriesNote', () => {
  it('names the hidden series and shows them all again on request', () => {
    const labels = [first?.label ?? '', second?.label ?? ''];
    const onShowAll = vi.fn();

    render(<HiddenSeriesNote labels={labels} onShowAll={onShowAll} />);

    expect(
      screen.getByText(akMT('reportModule.view.seriesHidden', { names: labels.join(', ') }))
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: akMT('reportModule.view.showAllSeries') }));

    expect(onShowAll).toHaveBeenCalledOnce();
  });
});

describe('ChartEmpty', () => {
  it('says there is nothing to draw', () => {
    render(<ChartEmpty />);

    expect(screen.getByText(akMT('reportModule.view.chartEmptyTitle'))).toBeInTheDocument();
    expect(screen.getByText(akMT('reportModule.view.chartEmptyBody'))).toBeInTheDocument();
  });
});
