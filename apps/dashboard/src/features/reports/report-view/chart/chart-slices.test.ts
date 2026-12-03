import { describe, expect, it } from 'vitest';

import { buildSlices, slicePath } from './chart-slices';
import type { ModelItem } from './chart-model';

const item = (label: string, total: number): ModelItem => ({
  label,
  sub: '',
  values: { n: total },
  idx: 0,
  total,
});

describe('buildSlices', () => {
  const items = [
    item('a', 10),
    item('b', 40),
    item('c', 30),
    item('d', 15),
    item('e', 5),
    item('z', 0),
  ];

  it('orders the slices from the largest, drops empty ones, and spans the full circle', () => {
    const slices = buildSlices(items, undefined, 'Other');

    expect(slices.map((slice) => slice.label)).toEqual(['b', 'c', 'd', 'a', 'e']);
    expect(slices.map((slice) => slice.share)).toEqual([0.4, 0.3, 0.15, 0.1, 0.05]);
    expect(slices[0]?.start).toBe(0);
    expect(slices[slices.length - 1]?.end).toBeCloseTo(Math.PI * 2);
  });

  it("keeps Luna's max_slices largest and adds up the rest as Other", () => {
    const slices = buildSlices(items, 3, 'Other');

    expect(slices.map((slice) => slice.label)).toEqual(['b', 'c', 'd', 'Other']);
    expect(slices[3]).toMatchObject({ value: 15, isOther: true });
    expect(slices[3]?.share).toBeCloseTo(0.15);
    expect(slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1);
  });

  it('has no Other when everything fits, and groups past eight slices by default', () => {
    expect(buildSlices(items, 5, 'Other').some((slice) => slice.isOther)).toBe(false);

    const many = Array.from({ length: 10 }, (_, index) => item(`c${index}`, 10 - index));

    expect(buildSlices(many, undefined, 'Other')).toHaveLength(9);
  });

  it('gives nothing for a chart with nothing in it', () => {
    expect(buildSlices([item('a', 0)], undefined, 'Other')).toEqual([]);
  });
});

describe('slicePath', () => {
  it('draws a wedge for a pie and a ring segment for a donut', () => {
    expect(slicePath(100, 0, 0, Math.PI / 2)).toBe(
      'M0.000,-100.000 A100,100 0 0 1 100.000,-0.000 L0,0 Z'
    );

    expect(slicePath(100, 50, 0, Math.PI / 2)).toContain('A50,50 0 0 0 0.000,-50.000 Z');
  });

  it('uses the large arc past a half turn, and stops a whole circle short of closing', () => {
    expect(slicePath(100, 0, 0, Math.PI * 1.5)).toContain('0 1 1');
    expect(slicePath(100, 0, 0, Math.PI * 2)).toContain('A100,100 0 1 1');
  });
});
