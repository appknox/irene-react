import { itemSummary, type ChartSeries } from './chart-dataset';
import { CATEGORY_CHAR_WIDTH } from './chart-styles';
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
  /** Whether each line's latest value and name are written at its end, in the room kept on the right. */
  endLabels: boolean;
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
  /** Whether the end away from the baseline is rounded: a lone bar, the last segment of a stack. */
  round: boolean;
}

/** A category as drawn: its bars, and where its total goes. */
export interface ChartRow {
  item: ModelItem;
  index: number;
  label: string;
  center: number;
  parts: ChartPart[];
  end: { x: number; y: number } | null;
}

/** The thickest a bar or column is drawn; a band is never filled. */
const MAX_BAR = 28;

/** The gap, in px, the surface leaves between stacked segments and neighbouring bars. */
const GAP = 2;

/** The width of the text written at a line's end: the value, then the series' name. */
const _endLabelWidth = (model: ChartModel) => {
  const last = model.items[model.items.length - 1];

  return Math.max(
    0,
    ...model.visible.map(
      (series) =>
        model.fmt(last?.values[series.key] ?? 0).length * 8 + 12 + series.label.length * 6.5
    )
  );
};

/** Whether the lines end far enough apart (16px) for their labels to sit side by side. */
const _endsApart = (model: ChartModel, plotH: number) => {
  const last = model.items[model.items.length - 1];

  const heights = model.visible
    .map((series) => model.pos(last?.values[series.key] ?? 0) * plotH)
    .sort((a, b) => a - b);

  return heights.every((height, at) => at === 0 || height - (heights[at - 1] ?? 0) >= 16);
};

/**
 * The height the category labels take under a standing chart: two lines when categories carry a
 * sub-label (a month over its year), one otherwise, and a sliver when the labels are off.
 *
 * @param model - The chart model.
 * @param settings - The chart settings.
 * @returns The height, in px.
 */
export function categoryLabelsHeight(model: ChartModel, settings: ChartSettings) {
  if (!settings.showXLabels) {
    return 8;
  }

  return model.hasSub ? 44 : 26;
}

/** The room on the left of lying bars: the rank, platform dot and name of a ranking, a name otherwise. */
const _lyingLeft = (model: ChartModel, settings: ChartSettings, W: number) => {
  if (!settings.showXLabels) {
    return 14;
  }

  if (!model.ranking) {
    return 210;
  }

  return W < 480 ? 170 : 236;
};

/** The room under lying bars: none for a ranking, which has no axis, else the value labels and title. */
const _lyingBottom = (model: ChartModel, settings: ChartSettings) => {
  if (model.ranking) {
    return 8;
  }

  return (settings.showYLabels ? 30 : 8) + (model.valTitle ? 26 : 0);
};

/** A lying row's natural height: room for each bar of a group, 30 for a ranking, 32 otherwise. */
const _naturalRowHeight = (model: ChartModel) => {
  if (model.type === 'grouped') {
    return model.visible.length * 16 + 16;
  }

  return model.ranking ? 30 : 32;
};

/** The layout of a chart whose bars lie down, in rows that shrink to 16px to fit a fixed height. */
function _lyingLayout(
  model: ChartModel,
  settings: ChartSettings,
  W: number,
  height?: number
): ChartLayout {
  const count = model.items.length;
  const left = _lyingLeft(model, settings, W);
  const top = 8 + (model.goal ? 20 : 0);
  const bottom = _lyingBottom(model, settings);
  const natural = _naturalRowHeight(model);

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
    endLabels: false,
  };
}

/** The layout of a chart whose bars or lines stand up, with room on the right for line end labels that fit. */
function _standingLayout(
  model: ChartModel,
  settings: ChartSettings,
  W: number,
  height?: number
): ChartLayout {
  const left = (settings.showYAxis && settings.showYLabels ? 48 : 14) + (model.valTitle ? 24 : 0);
  const bottom = categoryLabelsHeight(model, settings) + (model.catTitle ? 26 : 0);
  const top = model.goal ? 28 : 18;
  const H = height ?? 340;
  const plotH = H - top - bottom;
  const labelled = model.lines && !model.stacked && model.items.length > 0;
  const room = labelled ? _endLabelWidth(model) + 18 : 0;
  const endLabels = labelled && room < W * 0.4 && _endsApart(model, plotH);
  const right = endLabels ? room : 18;

  return {
    left,
    right,
    top,
    bottom,
    rowH: 0,
    plotW: W - left - right,
    plotH,
    H,
    W,
    endLabels,
  };
}

/**
 * The plot area for a chart of this width: rows of 32px (more for grouped, 30
 * for a ranking) when the bars lie down, a 340px tall plot when they stand up.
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

  return model.horizontal
    ? _lyingLayout(model, settings, W, height)
    : _standingLayout(model, settings, W, height);
}

/** The shortest segment a value is written in: 14px when every value is asked for, else 28px lying and 20px standing. */
const _minLength = (settings: ChartSettings, horizontal: boolean) => {
  if (settings.values === 'all') {
    return 14;
  }

  return horizontal ? 28 : 20;
};

/** The width of a semibold 12px value, about, with a little air either side. */
const _labelWidth = (label: string) => label.length * 7.5 + 8;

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
  length >= _minLength(settings, horizontal) &&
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

/**
 * What a bar is drawn in: its category's tone when it is the only series shown (a count by
 * severity, say), otherwise its series' colour.
 */
const _tint = (model: ChartModel, item: ModelItem, series: ChartSeries) =>
  model.visible.length === 1 && !model.combo && !series.custom && item.color
    ? { color: item.color, dark: item.darkText ?? false }
    : { color: series.color, dark: series.darkText };

/**
 * A stacked bar's segments, in series order, zeros skipped. Each but the last leaves a 2px
 * gap of surface on its far side, and only the last is rounded, so the stack has one
 * rounded end. Values are written inside when they fit; a lone series has its total at the tip instead.
 */
function _stackedParts(item: ModelItem, center: number, geometry: Geometry): ChartPart[] {
  const { model, settings, layout, band, xOf, yOf } = geometry;
  const showValues = settings.values !== 'off' && (model.visible.length > 1 || model.percent);
  const total = item.total || 1;
  const parts: ChartPart[] = [];
  let running = 0;

  const segments = model.visible.filter((series) => item.values[series.key]);

  segments.forEach((series, at) => {
    const raw = item.values[series.key] ?? 0;
    const value = model.percent ? (raw / total) * 100 : raw;
    const start = running;
    const label = model.percent ? `${Math.round(value)}%` : model.fmt(value);
    const isLast = at === segments.length - 1;
    const gap = isLast ? 0 : GAP;

    running += value;

    if (model.horizontal) {
      const x = xOf(start);
      const w = Math.max(xOf(running) - x - gap, 0);
      const h = Math.min(MAX_BAR, Math.round(layout.rowH * 0.6));

      parts.push({
        key: series.key,
        x,
        y: center - h / 2,
        w,
        h,
        ..._tint(model, item, series),
        text: showValues && _fits(settings, true, w, h, label) ? label : '',
        outside: '',
        round: isLast,
      });

      return;
    }

    const top = yOf(running);
    const h = Math.max(yOf(start) - top - gap, 0);
    const w = Math.min(band * 0.5, MAX_BAR);

    parts.push({
      key: series.key,
      x: center - w / 2,
      y: top + gap,
      w,
      h,
      ..._tint(model, item, series),
      text: showValues && _fits(settings, false, h, w, label) ? label : '',
      outside: '',
      round: isLast,
    });
  });

  return parts;
}

/** Grouped bars, one per series side by side 2px apart, each with its value at its tip. */
function _groupedParts(item: ModelItem, center: number, geometry: Geometry): ChartPart[] {
  const { model, settings, layout, band, yOf } = geometry;
  const showValues = settings.values !== 'off';
  const count = model.visible.length;

  return model.visible.map((series, index) => {
    const value = item.values[series.key] ?? 0;
    const label = showValues ? model.fmt(value) : '';

    if (model.horizontal) {
      return {
        key: series.key,
        x: layout.left,
        y: center - (count * 16) / 2 + index * 16 + 1,
        w: model.pos(value) * layout.plotW,
        h: 14,
        ..._tint(model, item, series),
        text: '',
        outside: label,
        round: true,
      };
    }

    const w = Math.max(Math.min(24, (band * 0.8) / count - GAP), 2);
    const y = yOf(value);

    return {
      key: series.key,
      x: center - (count * w + (count - 1) * GAP) / 2 + index * (w + GAP),
      y,
      w,
      h: yOf(0) - y,
      ..._tint(model, item, series),
      text: '',
      outside: label && _labelWidth(label) <= w + 2 * GAP + 12 ? label : '',
      round: true,
    };
  });
}

/**
 * Every category's geometry: where it sits, its bars, and where its total is
 * written.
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

    const label = itemSummary(item, model.visible);

    if (model.lines || model.combo) {
      return { item, index, label, center, parts: [], end: null };
    }

    if (!model.stacked) {
      return {
        item,
        index,
        label,
        center,
        parts: _groupedParts(item, center, geometry),
        end: null,
      };
    }

    const parts = _stackedParts(item, center, geometry);
    const capped = Math.min(item.total, model.domainMax);
    const showEnd = settings.values !== 'off' && !model.percent;

    if (!showEnd) {
      return { item, index, label, center, parts, end: null };
    }

    const end = model.horizontal
      ? { x: geometry.xOf(capped) + 8, y: center + 4.5 }
      : { x: center, y: geometry.yOf(capped) - 6 };

    return { item, index, label, center, parts, end };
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

/**
 * A rectangle rounded at 4px only at the end away from its baseline, square at the baseline.
 *
 * @param part - The bar's rectangle.
 * @param horizontal - Whether it lies down, so its data end is on the right.
 * @returns The path, ready for a `d` attribute.
 */
export function barPath(part: Pick<ChartPart, 'x' | 'y' | 'w' | 'h'>, horizontal: boolean) {
  const { x, y, w, h } = part;
  const r = Math.max(0, Math.min(4, w / 2, h / 2));

  if (horizontal) {
    return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
  }

  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * How many categories apart the x labels are drawn: close enough to name every one when they fit,
 * else every second, third ... so the longest label (up to 14 characters) fits whole.
 *
 * @param items - The chart's categories.
 * @param band - The width of one category.
 * @returns The step between drawn labels, at least 1.
 */
export function labelStep(items: readonly { label: string }[], band: number): number {
  const longest = Math.min(14, Math.max(4, ...items.map((item) => item.label.length)));

  return Math.max(1, Math.ceil((longest * CATEGORY_CHAR_WIDTH + 12) / Math.max(band, 1)));
}

/**
 * One category of the chart: a focusable group with its hover band, its bars
 * (a stacked bar with one rounded end, or grouped bars), the values on
 * them, its total and its name. Pointing at it or focusing it dims the others
 * and opens the tooltip.
 *
 * @param props.row - The category's geometry.
 * @param props.model - The chart model.
 * @param props.settings - The chart settings.
 * @param props.layout - The plot area.
 * @param props.hovered - The category the pointer or keyboard is on.
 * @param props.replayKey - Changes when the bars should grow again.
 * @param props.onHover - The pointer moved over, or focus reached, the category.
 * @param props.onLeave - The pointer or focus left it.
 */
