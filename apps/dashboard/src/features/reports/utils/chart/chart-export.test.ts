import { afterEach, describe, expect, it, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildChartSvg,
  chartFileName,
  downloadChart,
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

type _DrawingContext = Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'drawImage'>;

/** The part of a 2D context the PNG export draws with, recording each call; jsdom has no canvas of its own. */
const _recordingContext = (calls: unknown[][]): _DrawingContext => ({
  fillStyle: '',
  fillRect: (...args: unknown[]) => {
    calls.push(['fillRect', ...args]);
  },
  drawImage: (...args: unknown[]) => {
    calls.push(['drawImage', ...args.slice(1)]);
  },
});

describe('svgToPngBlob', () => {
  it('draws the svg on a white canvas at twice its size and returns the PNG', async () => {
    const calls: unknown[][] = [];

    const context = _recordingContext(calls);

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

    vi.spyOn(canvas, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);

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

/** An Image that loads or fails as soon as it is given a source. */
const stubImage = (outcome: 'load' | 'error') =>
  vi.stubGlobal(
    'Image',
    class {
      onload: () => void = () => undefined;
      onerror: () => void = () => undefined;
      set src(_: string) {
        queueMicrotask(() => (outcome === 'load' ? this.onload() : this.onerror()));
      }
    }
  );

type DrawingContext = Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'drawImage'>;

/** A canvas whose 2d context draws nothing, and which hands back the given image. */
const stubCanvas = (image: Blob | null) => {
  const context: DrawingContext = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };
  const canvas = document.createElement('canvas');

  vi.spyOn(canvas, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
  vi.spyOn(canvas, 'toBlob').mockImplementation((callback) => callback(image));

  const create = document.createElement.bind(document);

  vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
    tag === 'canvas' ? canvas : create(tag)
  );

  return canvas;
};

describe('exporting at the edges', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('keeps a font list that already ends in a generic family', () => {
    const live = drawn();

    live.querySelector('text')?.setAttribute('style', 'font-family: Arial, sans-serif');

    const copy = inlineSvgStyles(live);

    expect(copy.querySelector('text')?.style.getPropertyValue('font-family')).toBe(
      'Arial, sans-serif'
    );
  });

  it('reads an outlined swatch by its border, and an entry without one in grey', () => {
    document.body.innerHTML = `
      <ul data-test-chart-slices>
        <li><span style="border-top: 2px solid rgb(4, 5, 6)"></span><strong>Other</strong></li>
        <li><span>Plain</span></li>
      </ul>`;

    expect(readLegend(document.body)).toEqual([
      { color: 'rgb(4, 5, 6)', text: 'Other' },
      { color: '#8a8a8a', text: 'Plain' },
    ]);
  });

  it('sizes a chart without a width and height by its box, or the default size when it has none', () => {
    const live = drawn();

    live.removeAttribute('width');
    live.removeAttribute('height');

    expect(buildChartSvg(live, 'T', [])).toMatchObject({ width: 632, height: 44 + 340 + 16 });

    vi.spyOn(live, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 700, 250));

    expect(buildChartSvg(live, 'T', [])).toMatchObject({ width: 732, height: 44 + 250 + 16 });
  });

  it('fails when the image cannot be drawn', async () => {
    stubImage('error');

    await expect(svgToPngBlob({ markup: '<svg/>', width: 10, height: 10 })).rejects.toThrow(
      'The chart could not be drawn.'
    );
  });

  it('fails without a canvas to draw on', async () => {
    stubImage('load');

    const canvas = document.createElement('canvas');

    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    await expect(svgToPngBlob({ markup: '<svg/>', width: 10, height: 10 })).rejects.toThrow(
      'No canvas.'
    );
  });

  it('fails when the canvas gives no image back', async () => {
    stubImage('load');
    stubCanvas(null);

    await expect(svgToPngBlob({ markup: '<svg/>', width: 10, height: 10 })).rejects.toThrow(
      'No image.'
    );
  });
});

describe('downloadChart', () => {
  const save = () => {
    const created = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chart');
    const revoked = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue(undefined);

    return { created, revoked, clicked };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('saves the chart as an SVG named after the report and the chart, and frees it a second later', async () => {
    vi.useFakeTimers();

    const { created, revoked, clicked } = save();

    drawn();

    await downloadChart({
      container: document.querySelector('section'),
      reportTitle: 'Quarterly',
      chartTitle: 'Findings',
      format: 'svg',
    });

    const [blob] = created.mock.calls[0] ?? [];
    const link = clicked.mock.contexts[0];

    expect(blob).toBeInstanceOf(Blob);
    expect(blob instanceof Blob ? blob.type : '').toBe('image/svg+xml;charset=utf-8');
    expect(link instanceof HTMLAnchorElement ? link.download : '').toBe('Quarterly - Findings.svg');
    expect(revoked).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);

    expect(revoked).toHaveBeenCalledWith('blob:chart');
  });

  it('saves a PNG at twice the size when the page reports no pixel ratio', async () => {
    const { clicked } = save();

    stubImage('load');
    vi.stubGlobal('devicePixelRatio', 0);

    drawn();

    const canvas = stubCanvas(new Blob(['png'], { type: 'image/png' }));

    await downloadChart({
      container: document.querySelector('section'),
      reportTitle: '',
      chartTitle: 'Findings',
      format: 'png',
    });

    const link = clicked.mock.contexts[0];

    expect(canvas.width).toBe(480 * 2);
    expect(link instanceof HTMLAnchorElement ? link.download : '').toBe('Findings.png');
  });

  it('says the chart could not be downloaded when there is no chart drawn', async () => {
    const error = vi.spyOn(akNotify, 'error').mockReturnValue('');

    await downloadChart({ container: null, reportTitle: 'R', chartTitle: 'C', format: 'svg' });

    expect(error).toHaveBeenCalledWith(akMT('reportModule.view.chartDownloadFailed'));
  });
});
