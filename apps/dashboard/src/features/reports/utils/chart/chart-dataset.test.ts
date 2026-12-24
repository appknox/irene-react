import { describe, expect, it } from 'vitest';

import type { ApiReportChart, ApiSavedReportColumn } from '@irene/api/services/saved-report';

import { buildChartDataset, PALETTE, TONE_COLORS } from './chart-dataset';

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
    const chart: ApiReportChart = {
      type: 'stacked_bar',
      x: 'app',
      y: ['findings'],
      series: 'risk',
    };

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
      { label: 'shop', sub: 'iOS', platform: 'ios', values: { High: 2, Low: 4 } },
      { label: 'shop', sub: 'Android', platform: 'android', values: { High: 1 } },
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

    expect(platforms?.series.map((series) => series.color)).toEqual([
      'var(--color-android)',
      'var(--color-ios)',
    ]);
  });

  it('draws nothing for single figures or a chart without categories', () => {
    expect(
      buildChartDataset({ type: 'number', x: null, y: ['uploads'], series: null }, [], COLUMNS)
    ).toBeNull();

    expect(
      buildChartDataset({ type: 'bar', x: null, y: ['uploads'], series: null }, [], COLUMNS)
    ).toBeNull();
  });

  describe('with tones from Luna', () => {
    const rows = [
      { month: 'Sep', risk: 'Low', findings: 1 },
      { month: 'Sep', risk: 'Critical', findings: 2 },
      { month: 'Oct', risk: 'High', findings: 3 },
    ];

    it('locks severity series in severity order when every series has a severity tone', () => {
      const dataset = buildChartDataset(
        {
          type: 'stacked_bar',
          x: 'month',
          y: ['findings'],
          series: 'risk',
          tones: { Low: 'low', Critical: 'critical', High: 'high' },
        },
        rows,
        COLUMNS
      );

      expect(dataset?.series.map((series) => [series.key, series.locked])).toEqual([
        ['Critical', true],
        ['High', true],
        ['Low', true],
      ]);

      expect(dataset?.series.map((series) => series.color)).toEqual([
        'var(--color-severity-critical)',
        'var(--color-severity-high)',
        'var(--color-severity-low)',
      ]);
    });

    it('decides severity by tone, not by the name the series is written in', () => {
      const dataset = buildChartDataset(
        {
          type: 'stacked_bar',
          x: 'month',
          y: ['findings'],
          series: 'risk',
          tones: { Sévère: 'critical', Moyen: 'medium' },
        },
        [
          { month: 'Sep', risk: 'Moyen', findings: 1 },
          { month: 'Sep', risk: 'Sévère', findings: 2 },
        ],
        COLUMNS
      );

      expect(dataset?.series.map((series) => [series.key, series.locked, series.darkText])).toEqual(
        [
          ['Sévère', true, false],
          ['Moyen', true, true],
        ]
      );
    });

    it('colours unlocked series by tone and the rest from the palette in turn', () => {
      const dataset = buildChartDataset(
        {
          type: 'bar',
          x: 'month',
          y: ['uploads', 'findings'],
          series: null,
          tones: { Findings: 'warning' },
        },
        [{ month: 'Sep', uploads: 1, findings: 2 }],
        COLUMNS
      );

      expect(
        dataset?.series.map((series) => [series.color, series.darkText, series.locked])
      ).toEqual([
        [PALETTE[0], false, false],
        ['var(--color-warning)', true, false],
      ]);
    });

    it('gives each category its tone colour and puts severity categories in severity order', () => {
      const dataset = buildChartDataset(
        {
          type: 'bar',
          x: 'risk',
          y: ['findings'],
          series: null,
          tones: { Low: 'low', Critical: 'critical', Medium: 'medium' },
        },
        [
          { risk: 'Low', findings: 1 },
          { risk: 'Medium', findings: 5 },
          { risk: 'Critical', findings: 2 },
        ],
        COLUMNS
      );

      expect(dataset?.items.map((item) => [item.label, item.color, item.darkText])).toEqual([
        ['Critical', 'var(--color-severity-critical)', false],
        ['Medium', 'var(--color-severity-medium)', true],
        ['Low', 'var(--color-severity-low)', false],
      ]);
    });

    it('keeps the report order of severity categories that follow each other in time', () => {
      const dataset = buildChartDataset(
        {
          type: 'line',
          x: 'risk',
          y: ['findings'],
          series: null,
          tones: { Low: 'low', High: 'high' },
        },
        [
          { risk: 'Low', findings: 1 },
          { risk: 'High', findings: 2 },
        ],
        COLUMNS
      );

      expect(dataset?.ordered).toBe(true);
      expect(dataset?.items.map((item) => item.label)).toEqual(['Low', 'High']);
    });

    it('leaves categories without a tone uncoloured and in the report order', () => {
      const dataset = buildChartDataset(
        { type: 'bar', x: 'app', y: ['findings'], series: null, tones: { shop: 'danger' } },
        [
          { app: 'news', findings: 1 },
          { app: 'shop', findings: 2 },
        ],
        COLUMNS
      );

      expect(dataset?.items.map((item) => [item.label, item.color])).toEqual([
        ['news', undefined],
        ['shop', 'var(--color-danger)'],
      ]);
    });

    it('colours platform series by tone, and every tone has a token', () => {
      const dataset = buildChartDataset(
        {
          type: 'stacked_bar',
          x: 'month',
          y: ['uploads'],
          series: 'platform',
          tones: { Droid: 'android', Apple: 'ios' },
        },
        [
          { month: 'Sep', platform: 'Droid', uploads: 1 },
          { month: 'Sep', platform: 'Apple', uploads: 1 },
        ],
        COLUMNS
      );

      expect(dataset?.series.map((series) => series.color)).toEqual([
        'var(--color-android)',
        'var(--color-ios)',
      ]);

      expect(Object.keys(TONE_COLORS)).toHaveLength(13);
    });
  });
});

describe('buildChartDataset without column names', () => {
  it('names the axes and series by their fields when the report has no such columns', () => {
    const dataset = buildChartDataset(
      { type: 'bar', x: 'team', y: ['score'], series: null },
      [{ team: 'Red', score: 4 }],
      []
    );

    expect(dataset).toMatchObject({
      xTitle: 'team',
      yTitle: '',
      noun: 'team',
      series: [{ key: 'score', label: 'score' }],
      items: [{ label: 'Red', values: { score: 4 } }],
    });
  });

  it('counts nothing for a series chart that names no measure', () => {
    const dataset = buildChartDataset(
      { type: 'stacked_bar', x: 'app', y: [], series: 'risk' },
      [{ app: 'news', risk: 'Low', findings: 3 }],
      COLUMNS
    );

    expect(dataset?.yTitle).toBe('');
    expect(dataset?.items.map((item) => item.values)).toEqual([{ Low: 0 }]);
  });
});
