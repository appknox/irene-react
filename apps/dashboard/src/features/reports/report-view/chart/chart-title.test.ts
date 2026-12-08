import { describe, expect, it } from 'vitest';

import type { ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { chartTitle } from './chart-title';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: true },
  { field: 'risk', label: 'Severity', type: 'string', is_default: true },
  { field: 'apps', label: 'Apps', type: 'integer', is_default: true },
  { field: 'findings', label: 'Findings', type: 'integer', is_default: true },
];

describe('chartTitle', () => {
  it('names a chart by what it measures and what each bar is', () => {
    expect(chartTitle({ type: 'bar', x: 'platform', y: ['apps'], series: null }, COLUMNS)).toBe(
      'Apps by Platform'
    );
  });

  it('names the split when the bars are split into series', () => {
    expect(
      chartTitle({ type: 'stacked_bar', x: 'app', y: ['findings'], series: 'risk' }, COLUMNS)
    ).toBe('Findings by Severity per App');
  });

  it('names single figures, or a chart with no category, by what they measure', () => {
    expect(
      chartTitle({ type: 'number', x: null, y: ['apps', 'findings'], series: null }, COLUMNS)
    ).toBe('Apps, Findings');

    expect(chartTitle({ type: 'bar', x: null, y: ['apps'], series: null }, COLUMNS)).toBe('Apps');
  });

  it('falls back to the field for a column the report does not name', () => {
    expect(chartTitle({ type: 'line', x: 'month', y: ['uploads'], series: null }, COLUMNS)).toBe(
      'uploads by month'
    );
  });
});
