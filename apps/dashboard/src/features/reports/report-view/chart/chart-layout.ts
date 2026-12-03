import type { ChartModel, ModelItem } from './chart-model';
import type { ChartSettings } from './chart-settings';

/** The plot area inside the SVG. */
export interface ChartLayout {
  left: number;
  right: number;
  top: number;
  bottom: number;
  plotW: number;
  plotH: number;
  rowH: number;
  H: number;
  W: number;
}

/** One drawn rectangle of a category: a stacked segment or a grouped bar. */
export interface ChartPart {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  dark: boolean;
  /** The value written inside a stacked segment, when it fits. */
  text: string;
  /** The value written past a grouped bar. */
  outside: string;
}

/** A category as drawn: its bars, the clip that rounds a stacked bar's end, and where its total goes. */
export interface ChartRow {
  item: ModelItem;
  index: number;
  label: string;
  center: number;
  parts: ChartPart[];
  end: { x: number; y: number } | null;
  clip: { x: number; y: number; w: number; h: number } | null;
}

/**
 * The plot area for a chart of this width: rows of 40px (more for grouped)
 * when the bars lie down, a 340px tall plot when they stand up.
 *
 * @param model - The chart model.
 * @param settings - The chart settings.
 * @param width - The width the chart has.
 * @param height - A fixed height to fit into (the chat card's); rows shrink to 16px to fit it, never below.
 * @returns The layout.
 */
export function buildChartLayout(
  model: ChartModel,
  settings: ChartSettings,
  width: number,
  height?: number
): ChartLayout {
  const W = Math.max(width, 280);
  const count = model.items.length;

  if (model.horizontal) {
    const left = settings.showXLabels ? 210 : 14;
    const top = 8 + (model.goal ? 20 : 0);
    const bottom = (settings.showYLabels ? 30 : 8) + (model.valTitle ? 26 : 0);
    const natural = model.type === 'grouped' ? model.visible.length * 16 + 16 : 40;

    const rowH = height
      ? Math.max(16, Math.min(natural, (height - top - bottom) / Math.max(count, 1)))
      : natural;

    return {
      left,
      right: 52,
      top,
      bottom,
      rowH,
      plotW: W - left - 52,
      plotH: count * rowH,
      H: top + count * rowH + bottom,
      W,
    };
  }

  const left = (settings.showYAxis && settings.showYLabels ? 48 : 14) + (model.valTitle ? 24 : 0);
  const bottom = (settings.showXLabels ? (model.hasSub ? 44 : 26) : 8) + (model.catTitle ? 26 : 0);
  const top = model.goal ? 28 : 18;
  const H = height ?? 340;
  const right = model.rightAxis ? 52 : 18;

  return {
    left,
    right,
    top,
    bottom,
    rowH: 0,
    plotW: W - left - right,
    plotH: H - top - bottom,
    H,
    W,
  };
}

/** The width of a bold 13px value, about, with a little air either side. */
const _labelWidth = (label: string) => label.length * 8 + 8;

/**
 * Whether a value fits inside a segment of this length and thickness, as the Values
 * setting asks. The value is written across the segment, so in a horizontal bar it
 * must fit the length, and in a vertical one the thickness.
 */
const _fits = (
  settings: ChartSettings,
  horizontal: boolean,
  length: number,
  thickness: number,
  label: string
) =>
  (settings.values === 'all' ? length >= 14 : length >= (horizontal ? 28 : 20)) &&
  thickness >= 14 &&
  (horizontal ? length : thickness) >= _labelWidth(label);

interface Geometry {
  model: ChartModel;
  settings: ChartSettings;
  layout: ChartLayout;
  band: number;
  xOf: (value: number) => number;
  yOf: (value: number) => number;
}

/** A stacked bar's segments, in series order, zeros skipped; values inside when they fit. */
function _stackedParts(item: ModelItem, center: number, geometry: Geometry): ChartPart[] {
  const { model, settings, layout, band, xOf, yOf } = geometry;
  const showValues = settings.values !== 'off';
  const total = item.total || 1;
  const parts: ChartPart[] = [];
  let running = 0;

  model.visible.forEach((series) => {
    const raw = item.values[series.key] ?? 0;

    if (!raw) {
      return;
    }

    const value = model.percent ? (raw / total) * 100 : raw;
    const start = running;
    const label = model.percent ? `${Math.round(value)}%` : model.fmt(value);

    running += value;

    if (model.horizontal) {
      const x = xOf(start);
      const w = xOf(running) - x;
      const h = Math.max(22, Math.min(60, Math.round(layout.rowH * 0.5)));

      parts.push({
        key: series.key,
        x,
        y: center - h / 2,
        w,
        h,
        color: series.color,
        dark: series.darkText,
        text: showValues && _fits(settings, true, w, h, label) ? label : '',
        outside: '',
      });
    } else {
      const y = yOf(running);
      const h = yOf(start) - y;
      const w = Math.min(band * 0.62, 64);

      parts.push({
        key: series.key,
        x: center - w / 2,
        y,
        w,
        h,
        color: series.color,
        dark: series.darkText,
        text: showValues && _fits(settings, false, h, w, label) ? label : '',
        outside: '',
      });
    }
  });

  return parts;
}

/** Grouped bars, one per series side by side, with each value past the bar's end. */
function _groupedParts(item: ModelItem, center: number, geometry: Geometry): ChartPart[] {
  const { model, settings, layout, band, yOf } = geometry;
  const showValues = settings.values !== 'off';
  const count = model.visible.length;

  return model.visible.map((series, index) => {
    const value = item.values[series.key] ?? 0;

    if (model.horizontal) {
      return {
        key: series.key,
        x: layout.left,
        y: center - (count * 16) / 2 + index * 16 + 1,
        w: model.pos(value) * layout.plotW,
        h: 14,
        color: series.color,
        dark: series.darkText,
        text: '',
        outside: showValues ? model.fmt(value) : '',
      };
    }

    const groupW = Math.min(band * 0.8, count * 40);
    const w = groupW / count - 2;
    const y = yOf(value);

    return {
      key: series.key,
      x: center - groupW / 2 + (groupW / count) * index + 1,
      y,
      w,
      h: yOf(0) - y,
      color: series.color,
      dark: series.darkText,
      text: '',
      outside: showValues && w >= 20 ? model.fmt(value) : '',
    };
  });
}

/** The clip that rounds a stacked bar's far end and leaves its base square. */
const _clipFor = (parts: ChartPart[], horizontal: boolean) => {
  if (parts.length === 0) {
    return null;
  }

  const x = Math.min(...parts.map((part) => part.x));
  const y = Math.min(...parts.map((part) => part.y));
  const right = Math.max(...parts.map((part) => part.x + part.w));
  const bottom = Math.max(...parts.map((part) => part.y + part.h));

  return horizontal
    ? { x: x - 8, y, w: right - x + 8, h: bottom - y }
    : { x, y, w: right - x, h: bottom - y + 8 };
};

/**
 * Every category's geometry: where it sits, its bars, its clip and where its
 * total is written.
 *
 * @param model - The chart model.
 * @param settings - The chart settings.
 * @param layout - The plot area.
 * @returns One row per category, in drawn order.
 */
export function buildChartRows(
  model: ChartModel,
  settings: ChartSettings,
  layout: ChartLayout
): ChartRow[] {
  const band = model.horizontal ? layout.rowH : layout.plotW / Math.max(model.items.length, 1);

  const geometry: Geometry = {
    model,
    settings,
    layout,
    band,
    xOf: (value) => layout.left + model.pos(value) * layout.plotW,
    yOf: (value) => layout.top + layout.plotH * (1 - model.pos(value)),
  };

  return model.items.map((item, index) => {
    const start = model.horizontal ? layout.top + index * layout.rowH : layout.left + index * band;
    const center = start + band / 2;

    const label = `${item.label}${item.sub ? ` ${item.sub}` : ''}: ${model.visible
      .map((series) => `${item.values[series.key] ?? 0} ${series.label}`)
      .join(', ')}`;

    if (model.lines) {
      return { item, index, label, center, parts: [], end: null, clip: null };
    }

    if (model.combo) {
      const bars = _stackedParts(item, center, {
        ...geometry,
        model: { ...model, visible: model.comboBar ? [model.comboBar] : [], stacked: true },
      });

      return { item, index, label, center, parts: bars, end: null, clip: _clipFor(bars, false) };
    }

    if (!model.stacked) {
      return {
        item,
        index,
        label,
        center,
        parts: _groupedParts(item, center, geometry),
        end: null,
        clip: null,
      };
    }

    const parts = _stackedParts(item, center, geometry);
    const capped = Math.min(item.total, model.domainMax);

    const end = model.percent
      ? null
      : model.horizontal
        ? { x: geometry.xOf(capped) + 10, y: center + 5 }
        : { x: center, y: geometry.yOf(capped) - 6 };

    return { item, index, label, center, parts, end, clip: _clipFor(parts, model.horizontal) };
  });
}

/**
 * Where a category starts along the axis: its row's top when the bars lie
 * down, its band's left edge when they stand up.
 *
 * @param model - The chart model.
 * @param layout - The plot area.
 * @param index - The category's place.
 * @returns The coordinate.
 */
export const rowStart = (model: ChartModel, layout: ChartLayout, index: number) =>
  model.horizontal
    ? layout.top + index * layout.rowH
    : layout.left + index * (layout.plotW / Math.max(model.items.length, 1));
