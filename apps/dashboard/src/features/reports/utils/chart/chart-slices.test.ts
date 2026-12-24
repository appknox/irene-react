import { describe, expect, it } from 'vitest';

import { PALETTE } from './chart-dataset';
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

  it('has no Other when everything fits, and groups past six parts by default, five slices and Other', () => {
    expect(buildSlices(items, 5, 'Other').some((slice) => slice.isOther)).toBe(false);

    const many = Array.from({ length: 10 }, (_, index) => item(`c${index}`, 10 - index));

    expect(buildSlices(many, undefined, 'Other')).toHaveLength(6);
  });

  it("colours a slice by its category's tone, from the palette otherwise, and Other neutral", () => {
    const toned: ModelItem[] = [
      { ...item('critical', 40), color: 'var(--color-severity-critical)' },
      item('plain', 30),
      item('rest', 5),
    ];

    const slices = buildSlices(toned, 2, 'Other');

    expect(slices.map((slice) => slice.color)).toEqual([
      'var(--color-severity-critical)',
      PALETTE[1],
      'var(--color-neutral-400)',
    ]);
  });

  it('gives nothing for a chart with nothing in it', () => {
    expect(buildSlices([item('a', 0)], undefined, 'Other')).toEqual([]);
  });

  it('names a slice with its platform, and colours a sixth part past the palette neutral', () => {
    const six = Array.from({ length: 6 }, (_, index) => item(`p${index}`, 60 - index));
    const slices = buildSlices([{ ...item('app', 100), sub: 'iOS' }, ...six.slice(1)], 6, 'Other');

    expect(slices[0]?.label).toBe('app iOS');
    expect(slices).toHaveLength(6);
    expect(slices[5]?.color).toBe('var(--color-neutral-500)');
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

  it("rounds a slice's corners with arcs tangent to its edges", () => {
    const path = slicePath(100, 70, 0, Math.PI / 2, 4);

    expect(path.match(/A4,4 0 0 1/g)).toHaveLength(4);
    expect(path).toContain('A100,100 0 0 1');
    expect(path).toContain('A70,70 0 0 0');
  });

  it("keeps a pie's centre a point and shrinks the corners of a thin slice", () => {
    expect(slicePath(100, 0, 0, Math.PI / 2, 4)).toMatch(/L0,0 Z$/);
    expect(slicePath(100, 0, 0, 0.01, 4)).toMatch(/A0\.\d+,0\.\d+ 0 0 1/);
  });

  it('leaves a whole circle unrounded', () => {
    expect(slicePath(100, 70, 0, Math.PI * 2, 4)).not.toContain('A4,4');
  });

  it('takes the large arc, outside and in, for a rounded slice past a half turn', () => {
    expect(slicePath(100, 70, 0, Math.PI * 1.5, 4)).toContain('A100,100 0 1 1');
    expect(slicePath(100, 70, 0, Math.PI * 1.5, 4)).toContain('A70,70 0 1 0');
    expect(slicePath(100, 0, 0, Math.PI * 1.5, 4)).toContain('A100,100 0 1 1');
  });
});
