import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import type { ApiReportChart } from '@irene/api/services/saved-report';

import { chartTypeLabel, chartTypeOptions, initialChartType } from './chart-types';

const chart = (patch: Partial<ApiReportChart>): ApiReportChart => ({
  type: 'bar',
  x: 'app',
  y: ['findings'],
  series: null,
  ...patch,
});

const typesOf = (value: ApiReportChart) => chartTypeOptions(value).map((option) => option.type);

describe('initialChartType', () => {
  it('draws every type Luna can ask for as itself, a number excepted', () => {
    expect(initialChartType(chart({ type: 'horizontal_bar' }))).toBe('horizontal');
    expect(initialChartType(chart({ type: 'area' }))).toBe('area');
    expect(initialChartType(chart({ type: 'pie' }))).toBe('pie');
    expect(initialChartType(chart({ type: 'donut' }))).toBe('donut');
    expect(initialChartType(chart({ type: 'heatmap' }))).toBe('heatmap');
    expect(initialChartType(chart({ type: 'bar_line' }))).toBe('bar_line');
    expect(initialChartType(chart({ type: 'number' }))).toBeNull();
  });
});

describe('chartTypeOptions', () => {
  it('offers one measure over categories Bar, Horizontal bar, Pie and Donut', () => {
    expect(typesOf(chart({}))).toEqual(['stacked', 'horizontal', 'pie', 'donut']);
  });

  it('offers a chart of more categories than upright bars hold no upright bars, and draws it across', () => {
    const crowded = chartTypeOptions(chart({}), true).map((option) => option.type);

    expect(crowded).toEqual(['horizontal', 'pie', 'donut']);
    expect(initialChartType(chart({}), true)).toBe('horizontal');
  });

  it('offers data over time Line and Area, and with several series the bars too', () => {
    expect(typesOf(chart({ type: 'line' }))).toEqual(['line', 'area']);

    expect(typesOf(chart({ type: 'area', series: 'severity' }))).toEqual([
      'stacked',
      'grouped',
      'line',
      'area',
    ]);
  });

  it('offers a series column with one measure the heatmap beside the bars', () => {
    expect(typesOf(chart({ type: 'stacked_bar', series: 'severity' }))).toEqual([
      'stacked',
      'grouped',
      'horizontal',
      'heatmap',
    ]);
  });

  it('offers two measures Bar and line beside the bars, and no pie', () => {
    expect(typesOf(chart({ type: 'bar_line', y: ['findings', 'apps'] }))).toEqual([
      'stacked',
      'grouped',
      'horizontal',
      'bar_line',
    ]);
  });

  it('always offers the type Luna chose, even when the shape does not suit it', () => {
    expect(typesOf(chart({ type: 'heatmap' }))).toContain('heatmap');
    expect(typesOf(chart({ type: 'bar_line' }))).toContain('bar_line');
  });

  it('names Bar for one series and Stacked bar for several', () => {
    expect(chartTypeOptions(chart({}))[0]?.label()).toBe('Bar');
    expect(chartTypeOptions(chart({ series: 'severity' }))[0]?.label()).toBe('Stacked bar');
  });
});

describe('chartTypeLabel', () => {
  it('names the type on screen, Bar and line for two measures', () => {
    const twoMeasures = chart({ type: 'bar_line', y: ['findings', 'apps'] });

    expect(chartTypeLabel(twoMeasures, 'bar_line')).toBe(akMT('reportModule.view.chartBarLine'));
  });

  it('names nothing for a type the chart does not offer', () => {
    expect(chartTypeLabel(chart({ type: 'line' }), 'pie')).toBe('');
  });
});
