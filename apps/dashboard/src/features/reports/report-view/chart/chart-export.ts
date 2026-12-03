import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

/** The format a chart is downloaded in. */
export type ChartExportFormat = 'png' | 'svg';

/** One legend entry as it is on screen: its colour and its words. */
export interface ChartLegendItem {
  color: string;
  text: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const FALLBACK_FONT = 'sans-serif';
const HEAD_HEIGHT = 44;
const PAD = 16;
const LEGEND_ROW = 22;
const MAX_NAME_LENGTH = 120;
const MIN_WIDTH = 480;

/** The properties a drawn element needs written on it once its classes and stylesheet are gone. */
const INLINED = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-opacity',
  'stop-color',
  'stop-opacity',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
  'display',
  'visibility',
] as const;

/**
 * A name any filesystem takes: the characters they forbid and control
 * characters become spaces, runs of spaces collapse, and a name is cut to 120
 * characters.
 *
 * @param name - Whatever the report and chart are called.
 * @returns A name safe to save as.
 */
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .replaceAll(/[\\/:*?"<>|]/g, ' ')
    .replaceAll(/\p{Cc}/gu, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');

  return cleaned.slice(0, MAX_NAME_LENGTH).trim();
}

/**
 * The file's name: "report title - chart title" with the extension, cut so
 * the whole name stays within about 120 characters.
 *
 * @param reportTitle - The report's title.
 * @param chartTitle - The chart's title.
 * @param format - The file's format.
 * @returns The name.
 */
export function chartFileName(
  reportTitle: string,
  chartTitle: string,
  format: ChartExportFormat
): string {
  const base = sanitizeFileName([reportTitle, chartTitle].filter(Boolean).join(' - ')) || 'chart';

  return `${base.slice(0, MAX_NAME_LENGTH - format.length - 1).trim()}.${format}`;
}

const _escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** The font families with a generic fallback, so the file reads without the app's fonts. */
const _family = (computed: string) =>
  /sans-serif\s*$/i.test(computed) ? computed : `${computed || 'Open Sans'}, ${FALLBACK_FONT}`;

/**
 * A copy of a drawn svg with what it looks like written on each element
 * (colours from the theme's variables resolved, fonts, strokes), and no
 * classes, so it draws the same with no stylesheet.
 *
 * @param live - The svg on screen.
 * @returns The copy.
 */
export function inlineSvgStyles(live: SVGSVGElement): SVGSVGElement {
  const copy = live.cloneNode(true) as SVGSVGElement;
  const from = [live, ...live.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];

  from.forEach((source, index) => {
    const target = to[index];

    if (!target) {
      return;
    }

    const computed = getComputedStyle(source);

    INLINED.forEach((property) => {
      const value = computed.getPropertyValue(property);

      if (value) {
        (target as SVGElement).style.setProperty(
          property,
          property === 'font-family' ? _family(value) : value
        );
      }
    });

    target.removeAttribute('class');
    target.removeAttribute('tabindex');
    target.removeAttribute('data-test-chart-category');
  });

  /* The animation's end state, not its start. */
  copy.querySelectorAll('style').forEach((style) => style.remove());

  return copy;
}

/** The legend as it is on screen: the legend chips, or a pie's list of slices. */
export function readLegend(container: Element): ChartLegendItem[] {
  const entries = [
    ...container.querySelectorAll('[data-test-chart-legend] li, [data-test-chart-slices] li'),
  ];

  return entries.map((entry) => {
    const swatch = entry.querySelector('span[style]') as HTMLElement | null;
    const colors = swatch ? getComputedStyle(swatch) : null;
    const isFilled = colors && colors.backgroundColor !== 'rgba(0, 0, 0, 0)';

    return {
      color: (isFilled ? colors.backgroundColor : colors?.borderTopColor) || '#8a8a8a',
      text: [...entry.querySelectorAll('span:not([style]), strong')]
        .map((part) => part.textContent?.trim())
        .filter(Boolean)
        .join('  '),
    };
  });
}

interface BuiltSvg {
  markup: string;
  width: number;
  height: number;
}

/**
 * The file's svg: a white background, a heading strip with the chart's title
 * (and a `<title>` for readers of the file), the chart as it is drawn, and its
 * legend underneath when it has one.
 *
 * @param live - The chart's svg on screen.
 * @param title - The chart's title.
 * @param legend - The legend entries drawn outside the svg.
 * @returns The markup and its size.
 */
export function buildChartSvg(
  live: SVGSVGElement,
  title: string,
  legend: ChartLegendItem[]
): BuiltSvg {
  const chart = inlineSvgStyles(live);
  const box = live.getBoundingClientRect();
  const chartW = Number(live.getAttribute('width')) || Math.round(box.width) || 600;
  const chartH = Number(live.getAttribute('height')) || Math.round(box.height) || 340;
  const width = Math.max(chartW + PAD * 2, MIN_WIDTH);
  const chartX = Math.round((width - chartW) / 2);

  /* A column is as wide as the longest entry needs, so long names never run into the next. */
  const colW = Math.max(
    190,
    Math.ceil(Math.max(0, ...legend.map((item) => item.text.length)) * 7.4) + 34
  );

  const perRow = Math.max(1, Math.floor((width - PAD * 2) / colW));
  const legendH = legend.length > 0 ? Math.ceil(legend.length / perRow) * LEGEND_ROW + PAD : 0;
  const height = HEAD_HEIGHT + chartH + legendH + PAD;

  chart.setAttribute('x', String(chartX));
  chart.setAttribute('y', String(HEAD_HEIGHT));
  chart.setAttribute('width', String(chartW));
  chart.setAttribute('height', String(chartH));
  chart.removeAttribute('role');
  chart.removeAttribute('aria-label');

  const items = legend
    .map((item, index) => {
      const x = PAD + (index % perRow) * colW;
      const y = HEAD_HEIGHT + chartH + PAD + Math.floor(index / perRow) * LEGEND_ROW;

      return `<rect x="${x}" y="${y}" width="10" height="10" rx="2" fill="${_escape(item.color)}"/><text x="${x + 16}" y="${y + 9}" font-size="13" fill="#171717">${_escape(item.text)}</text>`;
    })
    .join('');

  const markup =
    `<svg xmlns="${SVG_NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Open Sans, ${FALLBACK_FONT}">` +
    `<title>${_escape(title)}</title>` +
    `<rect width="${width}" height="${height}" fill="#ffffff"/>` +
    `<text x="${PAD}" y="28" font-size="16" font-weight="700" fill="#171717">${_escape(title)}</text>` +
    `${new XMLSerializer().serializeToString(chart)}${items}</svg>`;

  return { markup, width, height };
}

/**
 * Draws the svg onto a white canvas at twice its size and returns it as a PNG.
 *
 * @param built - The svg and its size.
 * @param scale - How many pixels to a unit; the page's pixel ratio, at least 2.
 * @returns The image.
 */
export async function svgToPngBlob(built: BuiltSvg, scale = 2): Promise<Blob> {
  const image = new Image();
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(built.markup)}`;

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('The chart could not be drawn.'));
    image.src = url;
  });

  const canvas = document.createElement('canvas');

  canvas.width = built.width * scale;
  canvas.height = built.height * scale;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('No canvas.');
  }

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image.'))), 'image/png')
  );
}

const _save = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

interface DownloadChartOptions {
  /** The element holding the chart as drawn: its svg and, outside it, its legend. */
  container: Element | null;
  reportTitle: string;
  chartTitle: string;
  format: ChartExportFormat;
}

/**
 * Downloads the chart exactly as it is drawn on screen, as a PNG or an SVG
 * named "report - chart". Says so when it cannot.
 *
 * @param options.container - The element holding the chart.
 * @param options.reportTitle - The report's title.
 * @param options.chartTitle - The chart's title.
 * @param options.format - png or svg.
 */
export async function downloadChart({
  container,
  reportTitle,
  chartTitle,
  format,
}: Readonly<DownloadChartOptions>) {
  try {
    const live = container?.querySelector<SVGSVGElement>('[data-test-report-chart] svg');

    if (!container || !live) {
      throw new Error('No chart.');
    }

    const built = buildChartSvg(live, chartTitle, readLegend(container));
    const name = chartFileName(reportTitle, chartTitle, format);

    if (format === 'svg') {
      _save(new Blob([built.markup], { type: 'image/svg+xml;charset=utf-8' }), name);
    } else {
      _save(await svgToPngBlob(built, Math.max(2, window.devicePixelRatio || 1)), name);
    }
  } catch {
    akNotify.error(akMT('reportModule.view.chartDownloadFailed'));
  }
}
