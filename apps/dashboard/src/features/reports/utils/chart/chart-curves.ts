/** A point of a line, in SVG coordinates. */
export interface CurvePoint {
  x: number;
  y: number;
}

/** The sign of a slope as -1, 0 or 1, reading 0 for NaN as well. */
const _sign = (value: number) => {
  if (value > 0) {
    return 1;
  }

  return value < 0 ? -1 : 0;
};

/**
 * The tangent at each point of a monotone cubic (Fritsch–Carlson, as d3's curveMonotoneX): flat at
 * a peak or a trough and never steeper than three times a neighbouring segment, so the curve never
 * overshoots the data (a count never dips below zero between two points).
 *
 * @param points - The line's points, in order along x.
 * @returns One slope per point.
 */
function _tangents(points: CurvePoint[]): number[] {
  const slopes = points.slice(1).map((point, at) => {
    const from = points[at] as CurvePoint;
    const dx = point.x - from.x;

    return dx ? (point.y - from.y) / dx : 0;
  });

  const inner = points.map((point, at) => {
    const before = slopes[at - 1];
    const after = slopes[at];
    const previous = points[at - 1];
    const next = points[at + 1];

    if (before === undefined || after === undefined || !previous || !next) {
      return 0;
    }

    const h0 = point.x - previous.x;
    const h1 = next.x - point.x;
    const weighted = (before * h1 + after * h0) / (h0 + h1 || 1);

    return (
      (_sign(before) + _sign(after)) *
      Math.min(Math.abs(before), Math.abs(after), 0.5 * Math.abs(weighted))
    );
  });

  const end = (slope: number, next: number) => {
    const tangent = (3 * slope - next) / 2;

    if (_sign(tangent) !== _sign(slope)) {
      return 0;
    }

    return Math.abs(tangent) > 3 * Math.abs(slope) ? 3 * slope : tangent;
  };

  const last = points.length - 1;

  return inner.map((tangent, at) => {
    if (last < 2) {
      return slopes[0] ?? 0;
    }

    if (at === 0) {
      return end(slopes[0] ?? 0, inner[1] ?? 0);
    }

    return at === last ? end(slopes[last - 1] ?? 0, inner[last - 1] ?? 0) : tangent;
  });
}

const _n = (value: number) => Number(value.toFixed(2));

/**
 * A smooth line through the points, for a `d` attribute: a monotone cubic that keeps every peak
 * and trough where the data puts it. Points given right to left draw the same curve backwards
 * (an area's lower edge).
 *
 * @param points - The line's points.
 * @param start - "M" to start a new path, "L" to carry on from where the path is.
 * @returns The path commands; empty for no points.
 */
export function smoothPath(points: CurvePoint[], start: 'M' | 'L' = 'M'): string {
  const first = points[0];

  if (!first) {
    return '';
  }

  const tangents = _tangents(points);
  const parts = [`${start}${_n(first.x)},${_n(first.y)}`];

  points.slice(1).forEach((point, at) => {
    const from = points[at] as CurvePoint;
    const third = (point.x - from.x) / 3;
    const c1 = `${_n(from.x + third)},${_n(from.y + (tangents[at] ?? 0) * third)}`;
    const c2 = `${_n(point.x - third)},${_n(point.y - (tangents[at + 1] ?? 0) * third)}`;

    parts.push(`C${c1} ${c2} ${_n(point.x)},${_n(point.y)}`);
  });

  return parts.join(' ');
}
