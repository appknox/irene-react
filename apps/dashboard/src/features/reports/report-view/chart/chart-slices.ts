import { PALETTE } from './chart-dataset';
import type { ModelItem } from './chart-model';

/** Parts drawn when Luna gives no `max_slices`; the rest become "Other". */
export const DEFAULT_MAX_SLICES = 6;

/** The most parts a pie or donut shows, "Other" included: past it, the smallest fold into Other. */
export const MAX_PARTS = 6;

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
 * order, with everything smaller added up into one "Other" slice. At most six
 * parts show, so when more categories than that remain, five stand and the rest
 * are Other. Categories with nothing in them draw nothing.
 *
 * @param items - The categories, each with its total over the series shown.
 * @param maxSlices - How many slices to draw before grouping; defaults to six.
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
  const folds = positive.length > Math.min(limit, MAX_PARTS);
  const kept = folds ? positive.slice(0, Math.min(limit, MAX_PARTS - 1)) : positive;
  const rest = positive.slice(kept.length);
  const grand = positive.reduce((sum, item) => sum + item.total, 0) || 1;

  const entries = kept.map((item, index) => ({
    key: `${item.label}\u0000${item.sub}`,
    label: `${item.label}${item.sub ? ` ${item.sub}` : ''}`,
    value: item.total,
    color: item.color ?? PALETTE[index] ?? 'var(--color-neutral-500)',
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
 * @param corner - The radius its outer (and, for a ring, inner) corners are rounded by; 0 for sharp.
 * @returns The path, around (0, 0).
 */
export function slicePath(
  radius: number,
  inner: number,
  start: number,
  end: number,
  corner = 0
): string {
  const stop = Math.min(end, start + Math.PI * 2 - 0.0001);
  const c = _cornerFor(radius, inner, stop - start, corner);

  const point = (r: number, angle: number) =>
    `${(r * Math.sin(angle)).toFixed(3)},${(-r * Math.cos(angle)).toFixed(3)}`;

  if (c > 0) {
    return _roundedSlicePath({ radius, inner, start, stop, c, point });
  }

  const large = stop - start > Math.PI ? 1 : 0;
  const outer = `M${point(radius, start)} A${radius},${radius} 0 ${large} 1 ${point(radius, stop)}`;

  return inner > 0
    ? `${outer} L${point(inner, stop)} A${inner},${inner} 0 ${large} 0 ${point(inner, start)} Z`
    : `${outer} L0,0 Z`;
}

/**
 * The corner radius a slice can take: none for a whole circle, at most half the ring's width,
 * and small enough that the two rounded corners of a thin slice do not cross.
 */
function _cornerFor(radius: number, inner: number, span: number, corner: number): number {
  if (corner <= 0 || span >= Math.PI * 2 - 0.001) {
    return 0;
  }

  const half = Math.sin(Math.min(span, Math.PI) / 2);
  const fits = (radius * half) / (1 + half);
  const ring = inner > 0 ? (radius - inner) / 2 : radius / 2;

  return Math.max(0, Math.min(corner, ring, fits));
}

interface _RoundedSlice {
  radius: number;
  inner: number;
  start: number;
  stop: number;
  c: number;
  point: (r: number, angle: number) => string;
}

/**
 * A slice with its corners rounded by c: each corner is an arc of radius c tangent to the slice's
 * straight edge and to its outer (or inner) arc. A pie's centre stays a point.
 */
function _roundedSlicePath({ radius, inner, start, stop, c, point }: _RoundedSlice): string {
  const outerTurn = Math.asin(c / (radius - c));
  const outerEdge = Math.sqrt((radius - c) ** 2 - c ** 2);
  const large = stop - start - 2 * outerTurn > Math.PI ? 1 : 0;
  const bend = `A${c},${c} 0 0 1`;

  const outer = [
    `M${point(outerEdge, start)}`,
    `${bend} ${point(radius, start + outerTurn)}`,
    `A${radius},${radius} 0 ${large} 1 ${point(radius, stop - outerTurn)}`,
    `${bend} ${point(outerEdge, stop)}`,
  ].join(' ');

  if (inner <= 0) {
    return `${outer} L0,0 Z`;
  }

  const innerTurn = Math.asin(c / (inner + c));
  const innerEdge = Math.sqrt((inner + c) ** 2 - c ** 2);
  const innerLarge = stop - start - 2 * innerTurn > Math.PI ? 1 : 0;

  return [
    outer,
    `L${point(innerEdge, stop)}`,
    `${bend} ${point(inner, stop - innerTurn)}`,
    `A${inner},${inner} 0 ${innerLarge} 0 ${point(inner, start + innerTurn)}`,
    `${bend} ${point(innerEdge, start)}`,
    'Z',
  ].join(' ');
}
