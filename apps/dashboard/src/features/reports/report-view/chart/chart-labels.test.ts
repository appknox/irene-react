import { describe, expect, it } from 'vitest';

import { labelStep } from './chart-layout';
import { CATEGORY_CHAR_WIDTH } from './chart-styles';

const months = ['Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026'].map((label) => ({ label }));

describe('labelStep', () => {
  it('names every category when the longest label fits its band', () => {
    expect(labelStep(months, 120)).toBe(1);
  });

  it('skips categories so a month label fits whole instead of being cut', () => {
    const step = labelStep(months, 40);

    expect(step * 40 - 12).toBeGreaterThanOrEqual('Dec 2025'.length * CATEGORY_CHAR_WIDTH);
    expect(step).toBe(2);
  });

  it('caps the room it makes at 14 characters, so one long name does not hide most labels', () => {
    expect(labelStep([{ label: 'x'.repeat(60) }], 40)).toBe(
      labelStep([{ label: 'x'.repeat(14) }], 40)
    );
  });
});
