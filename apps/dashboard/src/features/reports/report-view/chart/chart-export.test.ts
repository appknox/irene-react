import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  buildChartSvg,
  chartFileName,
  inlineSvgStyles,
  readLegend,
  sanitizeFileName,
  svgToPngBlob,
} from './chart-export';

const drawn = () => {
  document.body.innerHTML = `
    <section>
      <div data-test-report-chart>
        <svg width="400" height="300" role="group" aria-label="x">
          <style>.rc-v{animation:x 1s}</style>
          <g class="rc-v" tabindex="0"><rect class="bar" x="0" y="0" width="10" height="20" style="fill:#ff0000" /></g>
          <text x="5" y="5" style="font-family: Open Sans">Hi &amp; bye</text>
        </svg>
      </div>
      <ul data-test-chart-legend>
        <li><button><span style="background: rgb(1, 2, 3)"></span><span>Critical</span><span>12</span></button></li>
      </ul>
    </section>`;

  return document.querySelector('svg') as SVGSVGElement;
};

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('file names', () => {
  it('replaces what filesystems forbid, collapses spaces and joins report and chart', () => {
    expect(sanitizeFileName('a/b:c*d?"e"<f>|g\\h')).toBe('a b c d e f g h');
    expect(sanitizeFileName('  ..hidden   name ')).toBe('hidden name');

    expect(chartFileName('Q3: findings', 'Findings by app', 'png')).toBe(
      'Q3 findings - Findings by app.png'
    );
  });

  it('keeps the whole name, extension included, within 120 characters', () => {
    expect(chartFileName('r'.repeat(300), 'c', 'svg')).toHaveLength(120);
    expect(chartFileName('', '', 'png')).toBe('chart.png');
  });
});

describe('inlineSvgStyles', () => {
  it('writes the drawn look on each element and drops classes, animations and focus stops', () => {
    const copy = inlineSvgStyles(drawn());
    const rect = copy.querySelector('rect') as SVGRectElement;
    const text = copy.querySelector('text') as SVGTextElement;

    expect(rect.style.getPropertyValue('fill')).toBe('rgb(255, 0, 0)');
    expect(rect.getAttribute('class')).toBeNull();
    expect(copy.querySelector('g')?.hasAttribute('tabindex')).toBe(false);
    expect(copy.querySelector('style')).toBeNull();
    expect(text.style.getPropertyValue('font-family')).toMatch(/Open Sans.*sans-serif$/);
  });
});

describe('readLegend', () => {
  it('reads each legend entry as its colour and words', () => {
    drawn();

    expect(readLegend(document.body)).toEqual([{ color: 'rgb(1, 2, 3)', text: 'Critical  12' }]);
  });
});

describe('buildChartSvg', () => {
  it('has xmlns, a viewBox, a white background, the title twice and the legend', () => {
    const { markup, width, height } = buildChartSvg(
      drawn(),
      'Findings & more',
      readLegend(document.body)
    );

    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const root = doc.documentElement;

    expect(root.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
    expect(root.getAttribute('viewBox')).toBe(`0 0 ${width} ${height}`);
    expect(root.querySelector('title')?.textContent).toBe('Findings & more');
    expect(root.querySelector('rect')?.getAttribute('fill')).toBe('#ffffff');
    expect(root.textContent).toContain('Critical  12');
    expect(root.textContent).toContain('Hi & bye');
    expect(width).toBe(480);
    expect(height).toBeGreaterThan(300 + 44);
  });
});

describe('svgToPngBlob', () => {
  it('draws the svg on a white canvas at twice its size and returns the PNG', async () => {
    const calls: unknown[][] = [];

    const context = {
      fillStyle: '',
      fillRect: (...args: unknown[]) => calls.push(['fillRect', ...args]),
      drawImage: (...args: unknown[]) => calls.push(['drawImage', ...args.slice(1)]),
    };

    vi.stubGlobal(
      'Image',
      class {
        onload: () => void = () => undefined;
        set src(_: string) {
          queueMicrotask(() => this.onload());
        }
      }
    );

    const canvas = document.createElement('canvas');

    vi.spyOn(canvas, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);

    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['x'], { type: 'image/png' }))
    );

    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    const blob = await svgToPngBlob({ markup: '<svg/>', width: 100, height: 50 });

    expect(blob.type).toBe('image/png');
    expect(canvas.width).toBe(200);
    expect(canvas.height).toBe(100);
    expect(context.fillStyle).toBe('#ffffff');

    expect(calls).toEqual([
      ['fillRect', 0, 0, 200, 100],
      ['drawImage', 0, 0, 200, 100],
    ]);
  });
});
