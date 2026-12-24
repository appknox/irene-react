import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import {
  buildChartSettings,
  buildDataset,
  buildDatasetItem,
  buildDatasetSeries,
} from '@tests/factories/chart';

import { barPath, buildChartLayout, buildChartRows, labelStep, rowStart } from './chart-layout';
import { buildChartModel } from './chart-model';
import { CATEGORY_CHAR_WIDTH } from './chart-styles';
import type { ChartDataset } from './chart-dataset';
import type { ChartSettings } from './chart-settings';

const draw = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}, width = 760) => {
  const settings = buildChartSettings(patch);
  const model = buildChartModel(dataset, settings);

  return { model, settings, layout: buildChartLayout(model, settings, width) };
};

/** Two series, so the bars are stacked or grouped rather than a ranking. */
const pair = () => [buildDatasetSeries(), buildDatasetSeries()];

describe('buildChartLayout for lying bars', () => {
  it('leaves the narrower name column of a ranking on a narrow chart', () => {
    const dataset = buildDataset({ count: 12 });
    const narrow = draw(dataset, { type: 'horizontal' }, 400).layout;
    const wide = draw(dataset, { type: 'horizontal' }, 900).layout;

    expect(narrow.left).toBe(170);
    expect(wide.left).toBe(236);
    expect(wide.rowH).toBe(30);
    expect(wide.bottom).toBe(8);
  });

  it('keeps the plot nearly to the edge when the category names are turned off', () => {
    const { layout } = draw(buildDataset({ count: 12, series: pair() }), {
      type: 'horizontal',
      showXLabels: false,
    });

    expect(layout.left).toBe(14);
  });

  it('makes room above the plot for a goal and below it for the value labels and title', () => {
    const { layout, model } = draw(buildDataset({ count: 12, series: pair() }), {
      type: 'horizontal',
      goalOn: true,
      goalValue: 20,
    });

    expect(model.goal).toBe(20);
    expect(layout.left).toBe(210);
    expect(layout.top).toBe(28);
    expect(layout.bottom).toBe(30 + 26);
  });

  it('leaves little room below when neither value labels nor a value title are drawn', () => {
    const { layout } = draw(buildDataset({ count: 12, series: pair(), yTitle: '' }), {
      type: 'horizontal',
      showYLabels: false,
    });

    expect(layout.bottom).toBe(8);
  });

  it('gives grouped rows 16px for each series shown, and plain stacked rows 32px', () => {
    const series = [buildDatasetSeries(), buildDatasetSeries(), buildDatasetSeries()];
    const grouped = draw(buildDataset({ count: 12, series }), { type: 'grouped' }).layout;
    const stacked = draw(buildDataset({ count: 12, series }), { type: 'stacked' }).layout;

    expect(grouped.rowH).toBe(series.length * 16 + 16);
    expect(stacked.rowH).toBe(32);
    expect(stacked.plotH).toBe(12 * 32);
  });

  it('shrinks the rows to fit a fixed height, never below 16px', () => {
    const settings = buildChartSettings({ type: 'horizontal' });
    const model = buildChartModel(buildDataset({ count: 12, series: pair() }), settings);

    expect(buildChartLayout(model, settings, 760, 250).rowH).toBe(16);
    expect(buildChartLayout(model, settings, 760, 300).rowH).toBeCloseTo((300 - 8 - 56) / 12);
    expect(buildChartLayout(model, settings, 760, 900).rowH).toBe(32);
  });

  it('never lays a chart out narrower than 280px', () => {
    expect(draw(buildDataset(), {}, 100).layout.W).toBe(280);
  });
});

describe('buildChartLayout for standing bars and lines', () => {
  it('drops the tick column and the category labels when Customize turns them off', () => {
    const { layout } = draw(buildDataset({ xTitle: '', yTitle: '' }), {
      showYAxis: false,
      showXLabels: false,
    });

    expect(layout.left).toBe(14);
    expect(layout.bottom).toBe(8);
    expect(layout.top).toBe(18);
    expect(layout.H).toBe(340);
  });

  it('makes room for a second label line when categories have a platform, and for a goal', () => {
    const series = [buildDatasetSeries()];

    const dataset = buildDataset({
      series,
      items: [buildDatasetItem(series, { sub: 'iOS' }), buildDatasetItem(series)],
    });

    const { layout } = draw(dataset, { goalOn: true, goalValue: 5 });

    expect(layout.left).toBe(48 + 24);
    expect(layout.bottom).toBe(44 + 26);
    expect(layout.top).toBe(28);
  });

  it('keeps room on the right for the end labels of lines that end apart', () => {
    const series = buildDatasetSeries();

    const dataset = buildDataset({
      ordered: true,
      series: [series],
      items: [10, 40].map((value) =>
        buildDatasetItem([series], { values: { [series.key]: value } })
      ),
    });

    const { layout } = draw(dataset, { type: 'line' }, 900);

    expect(layout.endLabels).toBe(true);
    expect(layout.right).toBeGreaterThan(18);
    expect(layout.plotW).toBe(900 - layout.left - layout.right);
  });

  it('leaves the end labels out when they would take too much of a narrow chart', () => {
    const series = buildDatasetSeries({ label: faker.lorem.words(8) });

    const dataset = buildDataset({ ordered: true, series: [series], count: 3 });
    const { layout } = draw(dataset, { type: 'line' }, 300);

    expect(layout.endLabels).toBe(false);
    expect(layout.right).toBe(18);
  });

  it('draws no end labels on stacked areas, nor on a line with no periods', () => {
    const stacked = draw(buildDataset({ ordered: true, series: pair() }), { type: 'area' });
    const empty = draw(buildDataset({ ordered: true, count: 0 }), { type: 'line' });

    expect(stacked.model.stacked).toBe(true);
    expect(stacked.layout.endLabels).toBe(false);
    expect(empty.layout.endLabels).toBe(false);
  });
});

describe('buildChartRows', () => {
  it('names each category with its platform and every shown value, for screen readers', () => {
    const series = pair();
    const item = buildDatasetItem(series, { sub: faker.helpers.arrayElement(['iOS', 'Android']) });
    const { model, settings, layout } = draw(buildDataset({ series, items: [item] }));
    const [row] = buildChartRows(model, settings, layout);

    expect(row?.label).toBe(
      `${item.label} ${item.sub}: ${series
        .map((entry) => `${item.values[entry.key]} ${entry.label}`)
        .join(', ')}`
    );
  });

  it('draws no bars for lines, which draw their own paths', () => {
    const { model, settings, layout } = draw(buildDataset({ ordered: true }), { type: 'line' });

    expect(buildChartRows(model, settings, layout).every((row) => row.parts.length === 0)).toBe(
      true
    );
  });

  it('skips empty segments, rounds only the last and writes the total past a stacked bar', () => {
    const series = pair();
    const [first, second] = series.map((entry) => entry.key);

    const items = [
      buildDatasetItem(series, { values: { [first ?? '']: 30, [second ?? '']: 0 } }),
      buildDatasetItem(series, { values: { [first ?? '']: 20, [second ?? '']: 25 } }),
    ];

    const { model, settings, layout } = draw(buildDataset({ series, items }), { sort: 'report' });
    const rows = buildChartRows(model, settings, layout);

    expect(rows[0]?.parts.map((part) => part.key)).toEqual([first]);
    expect(rows[1]?.parts.map((part) => part.round)).toEqual([false, true]);
    expect(rows[1]?.parts.map((part) => part.text)).toEqual(['20', '25']);
    expect(rows[1]?.end?.x).toBe(rows[1]?.center);
  });

  it('writes no total and no values when Values is off', () => {
    const { model, settings, layout } = draw(buildDataset({ series: pair() }), { values: 'off' });

    buildChartRows(model, settings, layout).forEach((row) => {
      expect(row.end).toBeNull();
      expect(row.parts.every((part) => part.text === '')).toBe(true);
    });
  });

  it('writes each share inside a 100% stacked bar and no total past it', () => {
    const series = pair();
    const [first, second] = series.map((entry) => entry.key);

    const items = Array.from({ length: 12 }, () =>
      buildDatasetItem(series, { values: { [first ?? '']: 30, [second ?? '']: 10 } })
    );

    const { model, settings, layout } = draw(buildDataset({ series, items }), {
      type: 'horizontal',
      stack100: true,
    });

    const [row] = buildChartRows(model, settings, layout);

    expect(row?.parts.map((part) => part.text)).toEqual(['75%', '25%']);
    expect(row?.end).toBeNull();
  });

  it('writes the total at the tip of a lying stacked bar, after its segments', () => {
    const { model, settings, layout } = draw(buildDataset({ count: 12, series: pair() }), {
      type: 'horizontal',
    });

    const rows = buildChartRows(model, settings, layout);

    rows.forEach((row) => {
      const last = row.parts[row.parts.length - 1];

      expect(row.end?.x).toBeGreaterThan((last?.x ?? 0) + (last?.w ?? 0));
      expect(row.end?.y).toBe(row.center + 4.5);
    });
  });

  it('writes values in narrow segments too when Values asks for all', () => {
    const series = pair();
    const [first, second] = series.map((entry) => entry.key);

    const items = Array.from({ length: 12 }, (_, at) =>
      buildDatasetItem(series, { values: { [first ?? '']: 100, [second ?? '']: at ? 6 : 1 } })
    );

    const auto = draw(buildDataset({ series, items }), { type: 'horizontal', sort: 'report' });

    const all = draw(buildDataset({ series, items }), {
      type: 'horizontal',
      sort: 'report',
      values: 'all',
    });

    const small = (layout: typeof auto) =>
      buildChartRows(layout.model, layout.settings, layout.layout)[1]?.parts[1];

    expect(small(auto)?.w).toBeGreaterThanOrEqual(14);
    expect(small(auto)?.w).toBeLessThan(28);
    expect(small(auto)?.text).toBe('');
    expect(small(all)?.text).toBe('6');
  });

  it("draws a lone series in its category's tone, and a picked colour over it", () => {
    const series = buildDatasetSeries();
    const tone = faker.color.rgb({ format: 'hex' });
    const picked = faker.color.rgb({ format: 'hex' });
    const item = buildDatasetItem([series], { color: tone, darkText: true });
    const dataset = buildDataset({ series: [series], items: [item] });
    const toned = draw(dataset);
    const custom = draw(dataset, { colors: { [series.key]: picked } });

    expect(buildChartRows(toned.model, toned.settings, toned.layout)[0]?.parts[0]).toMatchObject({
      color: tone,
      dark: true,
    });

    expect(buildChartRows(custom.model, custom.settings, custom.layout)[0]?.parts[0]?.color).toBe(
      picked
    );
  });

  it("writes white on a category's tone that does not say which ink it needs", () => {
    const series = buildDatasetSeries();
    const tone = faker.color.rgb({ format: 'hex' });
    const item = buildDatasetItem([series], { color: tone });
    const { model, settings, layout } = draw(buildDataset({ series: [series], items: [item] }));

    expect(buildChartRows(model, settings, layout)[0]?.parts[0]).toMatchObject({
      color: tone,
      dark: false,
    });
  });

  it('writes a grouped column its value above it only when the value fits its width', () => {
    const series = pair();
    const [first, second] = series.map((entry) => entry.key);

    const item = buildDatasetItem(series, {
      values: { [first ?? '']: 7, [second ?? '']: 123456789 },
    });

    const { model, settings, layout } = draw(buildDataset({ series, items: [item] }), {
      type: 'grouped',
    });

    const [row] = buildChartRows(model, settings, layout);

    expect(row?.parts.map((part) => part.outside)).toEqual(['7', '']);
    expect(row?.parts.every((part) => part.round)).toBe(true);
    expect(row?.end).toBeNull();
  });

  it('lays grouped bars side by side in their row, each with its value at its tip', () => {
    const series = pair();
    const dataset = buildDataset({ count: 12, series });
    const { model, settings, layout } = draw(dataset, { type: 'grouped' });
    const [row] = buildChartRows(model, settings, layout);
    const [top, bottom] = row?.parts ?? [];

    expect(model.horizontal).toBe(true);
    expect((bottom?.y ?? 0) - (top?.y ?? 0)).toBe(16);
    expect(top?.x).toBe(layout.left);
    expect(top?.outside).toBe(model.fmt(row?.item.values[series[0]?.key ?? ''] ?? 0));
  });

  it('writes no grouped values when Values is off', () => {
    const { model, settings, layout } = draw(buildDataset({ series: pair() }), {
      type: 'grouped',
      values: 'off',
    });

    buildChartRows(model, settings, layout).forEach((row) => {
      expect(row.parts.every((part) => part.outside === '')).toBe(true);
    });
  });
});

describe('rowStart', () => {
  it("gives a lying category its row's top and a standing one its band's left edge", () => {
    const lying = draw(buildDataset({ count: 12, series: pair() }), { type: 'horizontal' });
    const standing = draw(buildDataset({ count: 4 }));

    expect(rowStart(lying.model, lying.layout, 3)).toBe(lying.layout.top + 3 * lying.layout.rowH);

    expect(rowStart(standing.model, standing.layout, 2)).toBe(
      standing.layout.left + 2 * (standing.layout.plotW / 4)
    );
  });
});

describe('barPath', () => {
  const part = { x: 10, y: 20, w: 40, h: 30 };

  it('rounds the right end of a lying bar and the top of a standing one', () => {
    expect(barPath(part, true)).toBe('M10,20H46Q50,20 50,24V46Q50,50 46,50H10Z');
    expect(barPath(part, false)).toBe('M10,50V24Q10,20 14,20H46Q50,20 50,24V50Z');
  });

  it('rounds a thin bar by no more than half its thickness', () => {
    expect(barPath({ x: 0, y: 0, w: 4, h: 30 }, false)).toContain('Q0,0 2,0');
  });
});

describe('labelStep', () => {
  it('names every category when the labels fit, and every few when they do not', () => {
    const items = Array.from({ length: 10 }, () => ({ label: faker.string.alpha(14) }));

    expect(labelStep(items, 200)).toBe(1);
    expect(labelStep(items, 40)).toBe(Math.ceil((14 * CATEGORY_CHAR_WIDTH + 12) / 40));
    expect(labelStep([], 0)).toBe(Math.ceil(4 * CATEGORY_CHAR_WIDTH + 12));
  });
});
