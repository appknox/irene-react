import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportPreviewChart } from '@irene/api/services/report';
import type { ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { chartTitle } from '@/features/reports/utils/chart/chart-title';
import { renderWithProviders } from '@tests/render';

import { CardCharts } from './card-charts';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'severity', label: 'Severity', type: 'string', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: true },
  { field: 'findings', label: 'Findings', type: 'number', is_default: true },
];

const chartOf = (id: string, title: string, x: string): ApiReportPreviewChart => ({
  id,
  title,
  chart: { type: 'bar', x, y: ['findings'], series: null },
  columns: COLUMNS,
  data: [
    { [x]: 'one', findings: 3 },
    { [x]: 'two', findings: 1 },
  ],
});

const CHARTS = [
  chartOf('by-severity', 'Findings by severity', 'severity'),
  chartOf('by-platform', 'Findings by platform', 'platform'),
  chartOf('by-app', 'Findings by app', 'severity'),
];

/** The card's part: it keeps the chart in view, as the card does for its download. */
function Charts({ charts }: Readonly<{ charts: ApiReportPreviewChart[] }>) {
  const [selected, setSelected] = useState(0);

  return (
    <CardCharts charts={charts} selected={selected} onSelect={setSelected} chartRef={createRef()} />
  );
}

const dots = () => screen.queryAllByRole('button', { name: /^Show chart/ });

/*
  jsdom lays nothing out, and Embla places its slides from their offsets. Here the
  frame and each slide are as wide as a card, and slides sit side by side, so the
  real carousel runs: one snap per slide.
*/
const SLIDE_WIDTH = 300;

const slideIndex = (element: HTMLElement) =>
  element.dataset.slot === 'carousel-item' && element.parentElement
    ? [...element.parentElement.children].indexOf(element)
    : 0;

const layout = {
  offsetWidth: { get: () => SLIDE_WIDTH },
  offsetHeight: { get: () => 200 },
  offsetLeft: {
    get(this: HTMLElement) {
      return slideIndex(this) * SLIDE_WIDTH;
    },
  },
  offsetTop: { get: () => 0 },
};

const original = Object.fromEntries(
  Object.keys(layout).map((key) => [
    key,
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, key),
  ])
);

beforeAll(() => Object.defineProperties(HTMLElement.prototype, layout));

afterAll(() =>
  Object.entries(original).forEach(
    ([key, descriptor]) =>
      descriptor && Object.defineProperty(HTMLElement.prototype, key, descriptor)
  )
);

describe('CardCharts', () => {
  it('draws a single chart as it is, with no slider', () => {
    renderWithProviders(<Charts charts={CHARTS.slice(0, 1)} />);

    expect(document.querySelectorAll('[data-test-report-card-chart]')).toHaveLength(1);
    expect(document.querySelector('[data-test-report-card-charts]')).not.toBeInTheDocument();
    expect(dots()).toHaveLength(0);
  });

  it('slides several charts, one in view, named above, with a dot for each and no arrows', async () => {
    renderWithProviders(<Charts charts={CHARTS} />);

    const slider = screen.getByRole('region', { name: akMT('reportModule.chat.chartSlides') });

    expect(slider).toHaveAttribute('aria-roledescription', 'carousel');
    expect(document.querySelectorAll('[data-test-report-card-chart]')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /previous|next/i })).not.toBeInTheDocument();

    expect(document.querySelector('[data-test-report-card-chart-title]')).toHaveTextContent(
      'Findings by severity'
    );

    const slides = document.querySelectorAll('[aria-roledescription="slide"]');

    expect(slides[0]).not.toHaveAttribute('aria-hidden');
    expect(slides[1]).toHaveAttribute('aria-hidden', 'true');

    expect(await screen.findAllByRole('button', { name: /^Show chart/ })).toHaveLength(3);
    expect(dots()[0]).toHaveAttribute('aria-current', 'true');

    await userEvent.click(dots()[1]);

    expect(
      await screen.findByText('Findings by platform', {
        selector: '[data-test-report-card-chart-title]',
      })
    ).toBeInTheDocument();

    expect(dots()[1]).toHaveAttribute('aria-current', 'true');
  });

  it('lifts the dots while held and moves through the charts as the pointer drags along them', async () => {
    renderWithProviders(<Charts charts={CHARTS} />);
    await screen.findAllByRole('button', { name: /^Show chart/ });

    const row = dots()[0].parentElement as HTMLElement;

    /* Three dots side by side, 24px each. */
    [...row.children].forEach((dot, index) => {
      dot.getBoundingClientRect = () => ({ left: index * 24, width: 24 }) as DOMRect;
    });

    fireEvent.pointerDown(row, { pointerId: 1, clientX: 5 });
    expect(row).toHaveAttribute('data-held', 'true');

    fireEvent.pointerMove(row, { pointerId: 1, clientX: 70 });

    expect(
      await screen.findByText('Findings by app', {
        selector: '[data-test-report-card-chart-title]',
      })
    ).toBeInTheDocument();

    expect(dots()[2]).toHaveAttribute('aria-current', 'true');

    fireEvent.pointerUp(row, { pointerId: 1 });
    expect(row).not.toHaveAttribute('data-held');

    /* Released, moving over the dots no longer moves the charts. */
    fireEvent.pointerMove(row, { pointerId: 1, clientX: 5 });
    expect(dots()[2]).toHaveAttribute('aria-current', 'true');
  });

  it('names the first chart when the one asked for is gone, from its columns when it has no title', () => {
    const [first, ...rest] = CHARTS;
    const untitled = { ...first, title: '' };

    renderWithProviders(
      <CardCharts
        charts={[untitled, ...rest]}
        selected={CHARTS.length}
        onSelect={() => undefined}
        chartRef={createRef()}
      />
    );

    expect(document.querySelector('[data-test-report-card-chart-title]')).toHaveTextContent(
      chartTitle(untitled.chart, untitled.columns)
    );
  });
});
