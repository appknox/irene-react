import { describe, expect, it } from 'vitest';
import { toReportFilterChoice } from './choices';

describe('toReportFilterChoice', () => {
  it('reads the [label, value] pair Luna sends', () => {
    expect(toReportFilterChoice(['High', 'High'])).toEqual({ label: 'High', value: 'High' });
  });

  it('keeps an object from an older Luna as it is', () => {
    expect(toReportFilterChoice({ value: '2', label: 'Medium' })).toEqual({
      value: '2',
      label: 'Medium',
    });
  });
});
