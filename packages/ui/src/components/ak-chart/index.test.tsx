import { render, screen } from '@testing-library/react';
import * as echarts from 'echarts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AkChart } from '@irene/ui/ak-chart';

/* ECharts draws into a canvas, which jsdom has none of: what it was told is what is asserted. */
vi.mock('echarts', () => ({
  init: vi.fn(() => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() })),
}));

/** The observer's callback, so a layout pass can be run on demand. */
let observed: (() => void) | undefined;

const sizeTheBox = (size: number) => {
  for (const measure of ['clientWidth', 'clientHeight']) {
    Object.defineProperty(HTMLElement.prototype, measure, { configurable: true, value: size });
  }
};

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observed = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  observed = undefined;
  sizeTheBox(0);
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('AkChart', () => {
  it('names what it draws, since a canvas reads as nothing', () => {
    render(<AkChart option={{}} ariaLabel="Scan activity" />);

    expect(screen.getByRole('figure', { name: 'Scan activity' })).toBeInTheDocument();
  });

  it('takes the size it is given', () => {
    render(<AkChart option={{}} ariaLabel="Scan activity" className="h-64" />);

    expect(screen.getByRole('figure', { name: 'Scan activity' })).toHaveClass('h-64');
  });

  it('draws nothing where the box has no size, rather than failing', () => {
    render(
      <AkChart option={{ series: [{ type: 'bar', data: [1, 2] }] }} ariaLabel="Scan activity" />
    );

    expect(screen.getByRole('figure', { name: 'Scan activity' })).toBeEmptyDOMElement();
  });
});

describe('the chart inside the box', () => {
  const OPTION = { series: [{ type: 'bar', data: [1, 2] }] };

  /* A box inside a grid measures zero on the first pass, which ECharts refuses. */
  it('builds nothing until the box has been laid out', () => {
    render(<AkChart option={OPTION} ariaLabel="Scan activity" />);

    expect(echarts.init).not.toHaveBeenCalled();
  });

  it('builds the chart once the box has a size', () => {
    sizeTheBox(400);

    render(<AkChart option={OPTION} ariaLabel="Scan activity" />);

    expect(echarts.init).toHaveBeenCalledTimes(1);
    expect(vi.mocked(echarts.init).mock.calls[0][2]).toEqual({ renderer: 'canvas' });
  });

  it('tells the chart what to draw once it is built', () => {
    sizeTheBox(400);

    render(<AkChart option={OPTION} ariaLabel="Scan activity" />);

    expect(vi.mocked(echarts.init).mock.results[0].value.setOption).toHaveBeenCalledWith(
      OPTION,
      true
    );
  });

  it('resizes the chart it already built rather than building another', () => {
    sizeTheBox(400);

    render(<AkChart option={OPTION} ariaLabel="Scan activity" />);

    observed?.();

    expect(echarts.init).toHaveBeenCalledTimes(1);
    expect(vi.mocked(echarts.init).mock.results[0].value.resize).toHaveBeenCalled();
  });

  it('draws the option it is given again when that option changes', () => {
    sizeTheBox(400);

    const { rerender } = render(<AkChart option={OPTION} ariaLabel="Scan activity" />);
    const next = { series: [{ type: 'line', data: [3] }] };

    rerender(<AkChart option={next} ariaLabel="Scan activity" />);

    expect(vi.mocked(echarts.init).mock.results[0].value.setOption).toHaveBeenLastCalledWith(
      next,
      true
    );
  });

  it('throws the chart away with the component that held it', () => {
    sizeTheBox(400);

    const { unmount } = render(<AkChart option={OPTION} ariaLabel="Scan activity" />);

    unmount();

    expect(vi.mocked(echarts.init).mock.results[0].value.dispose).toHaveBeenCalled();
  });
});
