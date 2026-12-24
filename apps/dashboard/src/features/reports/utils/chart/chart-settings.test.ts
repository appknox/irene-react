import { describe, expect, it } from 'vitest';
import { baseChartSettings, resolveChartSettings, toSavedChartSettings } from './chart-settings';

describe('chart settings to save', () => {
  it('saves nothing once the settings are back at the base, so a reset clears the change', () => {
    const base = baseChartSettings('grouped');

    expect(toSavedChartSettings(base, { ...base })).toBeNull();
  });

  it('saves the whole settings after a change, and draws with them over the base', () => {
    const base = baseChartSettings('stacked');
    const saved = toSavedChartSettings(base, { ...base, grid: false });

    expect(saved).toMatchObject({ type: 'stacked', grid: false });
    expect(resolveChartSettings(base, saved)).toEqual({ ...base, grid: false });
    expect(resolveChartSettings(base, null)).toEqual(base);
  });
});
