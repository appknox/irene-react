import { describe, expect, it } from 'vitest';

import type { ApiReportChart, ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { buildChartDataset } from './chart-dataset';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'month', label: 'Month', type: 'string', is_default: true },
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: true },
  { field: 'risk', label: 'Severity', type: 'string', is_default: true },
  { field: 'uploads', label: 'Uploads', type: 'integer', is_default: true },
  { field: 'findings', label: 'Findings', type: 'integer', is_default: true },
];

describe('buildChartDataset', () => {
  it('makes each measure a series, adding up rows that share a category', () => {
    const chart: ApiReportChart = { type: 'line', x: 'month', y: ['uploads'], series: null };

    const dataset = buildChartDataset(
      chart,
      [
        { month: 'Sep', uploads: 3 },
        { month: 'Sep', uploads: 2 },
        { month: 'Oct', uploads: 'n/a' },
      ],
      COLUMNS
    );

    expect(dataset).toMatchObject({
      ordered: true,
      xTitle: 'Month',
      yTitle: 'Uploads',
      noun: 'month',
      series: [{ key: 'uploads', label: 'Uploads', locked: false }],
      items: [
        { label: 'Sep', values: { uploads: 5 } },
        { label: 'Oct', values: { uploads: 0 } },
      ],
    });
  });

  it('makes each value of the series column a series, severities in their fixed order and colours', () => {
    const chart: ApiReportChart = { type: 'stacked_bar', x: 'app', y: ['findings'], series: 'risk' };

    const dataset = buildChartDataset(
      chart,
      [
        { app: 'news', risk: 'Low', findings: 7 },
        { app: 'news', risk: 'Critical', findings: 6 },
        { app: 'shop', risk: 'Medium', findings: 3 },
      ],
      COLUMNS
    );

    expect(dataset?.ordered).toBe(false);
    expect(dataset?.yTitle).toBe('Findings');

    expect(dataset?.series.map((series) => [series.key, series.locked, series.darkText])).toEqual([
      ['Critical', true, false],
      ['Medium', true, true],
      ['Low', true, false],
    ]);

    expect(dataset?.series[0]?.color).toBe('var(--color-severity-critical)');

    expect(dataset?.items).toEqual([
      { label: 'news', sub: '', values: { Low: 7, Critical: 6 } },
      { label: 'shop', sub: '', values: { Medium: 3 } },
    ]);
  });

  it('tells categories apart by the other shown columns and writes them after the name', () => {
    const dataset = buildChartDataset(
      { type: 'stacked_bar', x: 'app', y: ['findings'], series: 'risk' },
      [
        { app: 'shop', platform: 'iOS', risk: 'High', findings: 2 },
        { app: 'shop', platform: 'Android', risk: 'High', findings: 1 },
        { app: 'shop', platform: 'iOS', risk: 'Low', findings: 4 },
      ],
      COLUMNS
    );

    expect(dataset?.items).toEqual([
      { label: 'shop', sub: 'iOS', values: { High: 2, Low: 4 } },
      { label: 'shop', sub: 'Android', values: { High: 1 } },
    ]);
  });

  it('gives platforms their own colours and leaves several measures without one axis title', () => {
    const dataset = buildChartDataset(
      { type: 'bar', x: 'month', y: ['uploads', 'findings'], series: null },
      [{ month: 'Sep', uploads: 1, findings: 2 }],
      COLUMNS
    );

    expect(dataset?.yTitle).toBe('');

    const platforms = buildChartDataset(
      { type: 'stacked_bar', x: 'month', y: ['uploads'], series: 'platform' },
      [
        { month: 'Sep', platform: 'Android', uploads: 1 },
        { month: 'Sep', platform: 'iOS', uploads: 1 },
      ],
      COLUMNS
    );

    expect(platforms?.series.map((series) => series.color)).toEqual(['var(--color-android)', 'var(--color-ios)']);
  });

  it('draws nothing for single figures or a chart without categories', () => {
    expect(buildChartDataset({ type: 'number', x: null, y: ['uploads'], series: null }, [], COLUMNS)).toBeNull();
    expect(buildChartDataset({ type: 'bar', x: null, y: ['uploads'], series: null }, [], COLUMNS)).toBeNull();
  });
});
