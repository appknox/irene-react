import { PALETTE } from './chart-dataset';
import type { ModelItem } from './chart-model';

/** Slices drawn when Luna gives no `max_slices`; the rest become "Other". */
export const DEFAULT_MAX_SLICES = 8;

/** One slice of a pie or donut, with the angles it spans (radians, from twelve o'clock, clockwise). */
export interface ChartSlice {
  key: string;
  label: string;
  value: number;
  /** Its share of the whole, 0 to 1. */
  share: number;
  color: string;
  start: number;
  end: number;
  isOther: boolean;
}

/**
 * The slices for these categories: the largest `maxSlices` by value, in that
 * order, with everything smaller added up into one "Other" slice. Categories
 * with nothing in them draw nothing.
 *
 * @param items - The categories, each with its total over the series shown.
 * @param maxSlices - How many slices to draw before grouping; defaults to eight.
 * @param otherLabel - The name of the grouped slice.
 * @returns The slices, from the largest, with their angles.
 */
export function buildSlices(
  items: ModelItem[],
  maxSlices: number | undefined,
  otherLabel: string
): ChartSlice[] {
  const limit = Math.max(1, Math.floor(maxSlices ?? DEFAULT_MAX_SLICES));
  const positive = items.filter((item) => item.total > 0).sort((a, b) => b.total - a.total);
  const kept = positive.slice(0, limit);
  const rest = positive.slice(limit);
  const grand = positive.reduce((sum, item) => sum + item.total, 0) || 1;

  const entries = kept.map((item, index) => ({
    key: `${item.label}\u0000${item.sub}`,
    label: `${item.label}${item.sub ? ` ${item.sub}` : ''}`,
    value: item.total,
    color: PALETTE[index % PALETTE.length] ?? 'var(--color-info)',
    isOther: false,
  }));

  if (rest.length > 0) {
    entries.push({
      key: 'other',
      label: otherLabel,
      value: rest.reduce((sum, item) => sum + item.total, 0),
      color: 'var(--color-neutral-400)',
      isOther: true,
    });
  }

  let angle = 0;

  return entries.map((entry) => {
    const share = entry.value / grand;
    const start = angle;

    angle += share * Math.PI * 2;

    return { ...entry, share, start, end: angle };
  });
}

/**
 * The outline of a slice: a wedge from the centre for a pie, a ring segment
 * when `inner` is above zero. A slice that is the whole circle stops a hair
 * short, since an arc cannot start and end on the same point.
 *
 * @param radius - The outer radius.
 * @param inner - The inner radius; 0 for a pie.
 * @param start - Where the slice starts, in radians from twelve o'clock.
 * @param end - Where it ends.
 * @returns The path, around (0, 0).
 */
export function slicePath(radius: number, inner: number, start: number, end: number): string {
  const stop = Math.min(end, start + Math.PI * 2 - 0.0001);

  const point = (r: number, angle: number) =>
    `${(r * Math.sin(angle)).toFixed(3)},${(-r * Math.cos(angle)).toFixed(3)}`;

  const large = stop - start > Math.PI ? 1 : 0;
  const outer = `M${point(radius, start)} A${radius},${radius} 0 ${large} 1 ${point(radius, stop)}`;

  return inner > 0
    ? `${outer} L${point(inner, stop)} A${inner},${inner} 0 ${large} 0 ${point(inner, start)} Z`
    : `${outer} L0,0 Z`;
}
