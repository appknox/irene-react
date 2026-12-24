import { describe, expect, it } from 'vitest';
import { smoothPath } from './chart-curves';

/** The y of a cubic segment at t, from "C x1,y1 x2,y2 x,y" and the point it starts from. */
const _cubicY = (from: number, c1: number, c2: number, to: number, t: number) =>
  (1 - t) ** 3 * from + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * to;

const _segments = (path: string) =>
  [...path.matchAll(/C([\d.-]+),([\d.-]+) ([\d.-]+),([\d.-]+) ([\d.-]+),([\d.-]+)/g)].map((m) =>
    m.slice(1).map(Number)
  );

describe('smoothPath', () => {
  it('passes through every point with curves', () => {
    const path = smoothPath([
      { x: 0, y: 50 },
      { x: 10, y: 20 },
      { x: 20, y: 40 },
    ]);

    expect(path.startsWith('M0,50 C')).toBe(true);
    expect(path).toContain(' 10,20 C');
    expect(path.endsWith(' 20,40')).toBe(true);
  });

  it('never overshoots: a dip to the baseline stays on it', () => {
    const points = [
      { x: 0, y: 10 },
      { x: 10, y: 100 },
      { x: 20, y: 100 },
      { x: 30, y: 5 },
    ];

    let from = points[0]?.y ?? 0;

    for (const [, c1y, , c2y, , y] of _segments(smoothPath(points))) {
      for (let t = 0; t <= 1; t += 0.05) {
        const at = _cubicY(from, c1y ?? 0, c2y ?? 0, y ?? 0, t);

        expect(at).toBeGreaterThanOrEqual(5 - 1e-6);
        expect(at).toBeLessThanOrEqual(100 + 1e-6);
      }

      from = y ?? 0;
    }
  });

  it('draws a flat run flat, carries on a path with L and gives nothing for no points', () => {
    expect(
      smoothPath(
        [
          { x: 0, y: 5 },
          { x: 10, y: 5 },
        ],
        'L'
      )
    ).toBe('L0,5 C3.33,5 6.67,5 10,5');

    expect(smoothPath([])).toBe('');
  });

  it('draws a lone point as just a start', () => {
    expect(smoothPath([{ x: 5, y: 7 }])).toBe('M5,7');
  });

  it('draws points on one vertical without dividing by zero', () => {
    const path = smoothPath([
      { x: 4, y: 0 },
      { x: 4, y: 10 },
      { x: 4, y: 20 },
    ]);

    expect(path).not.toContain('NaN');
    expect(path).toBe('M4,0 C4,0 4,10 4,10 C4,10 4,20 4,20');
  });
});
