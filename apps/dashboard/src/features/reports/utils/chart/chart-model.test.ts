import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import {
  buildChartModel,
  makeFormatter,
  middleEllipsis,
  niceTicks,
  readsDark,
} from './chart-model';

import { buildChartLayout, buildChartRows } from './chart-layout';
import { DEFAULT_CHART_SETTINGS, type ChartSettings } from './chart-settings';
import type { ChartDataset } from './chart-dataset';

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'].map((label) => ({
  key: label,
  label,
  color: `var(--color-severity-${label.toLowerCase()})`,
  darkText: label === 'Medium',
  locked: true,
}));

/* The design's eleven apps, by critical, high, medium and low. */
const APPS: Array<[string, string, number[]]> = [
  ['com.demo.news', 'iOS', [6, 7, 3, 7]],
  ['com.demo.travel', 'iOS', [3, 4, 9, 5]],
  ['com.demo.fitness', 'iOS', [3, 4, 4, 3]],
  ['com.appknox.mfva', 'Android', [2, 5, 15, 2]],
  ['com.demo.shop', 'iOS', [2, 3, 11, 7]],
  ['com.demo.insure', 'Android', [2, 3, 6, 5]],
  ['com.demo.banking', 'Android', [2, 2, 8, 6]],
  ['com.demo.wallet', 'Android', [1, 5, 5, 6]],
  ['com.demo.health', 'Android', [1, 4, 8, 1]],
  ['com.demo.chat', 'Android', [0, 2, 8, 4]],
  ['com.demo.shop', 'Android', [0, 1, 6, 5]],
];

const DATASET: ChartDataset = {
  ordered: false,
  xTitle: 'Namespace',
  yTitle: 'Findings',
  noun: 'apps',
  series: SEVERITIES,
  items: APPS.map(([label, sub, values]) => ({
    label,
    sub,
    values: Object.fromEntries(SEVERITIES.map((series, index) => [series.key, values[index] ?? 0])),
  })),
};

const settings = (patch: Partial<ChartSettings> = {}): ChartSettings => ({
  ...DEFAULT_CHART_SETTINGS,
  ...patch,
});

describe('niceTicks', () => {
  it('spaces about five round ticks from 0 past the largest value', () => {
    expect(niceTicks(24)).toEqual([0, 5, 10, 15, 20, 25]);
    expect(niceTicks(9)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe('makeFormatter', () => {
  it('applies the multiplier, compact units, decimals, separators, prefix and suffix', () => {
    expect(makeFormatter(settings(), false)(1234)).toBe('1,234');
    expect(makeFormatter(settings({ separators: false }), false)(1234)).toBe('1234');
    expect(makeFormatter(settings({ compact: true }), false)(1200)).toBe('1.2K');

    expect(makeFormatter(settings({ decimals: '2', prefix: '$', suffix: ' apps' }), false)(3)).toBe(
      '$3.00 apps'
    );

    expect(makeFormatter(settings({ multiply: '100', suffix: '%' }), false)(0.25)).toBe('25%');
    expect(makeFormatter(settings(), true)(33.4)).toBe('33%');
  });
});

describe('middleEllipsis', () => {
  it('cuts long labels in the middle so both ends stay readable', () => {
    expect(middleEllipsis('com.demo.news', 26)).toBe('com.demo.news');
    expect(middleEllipsis('com.appknox.verylongname.banking', 12)).toBe('com.ap…nking');
  });
});

describe('readsDark', () => {
  it('picks the text that reads better on a colour, and none for a theme colour', () => {
    expect(readsDark('#FFE066')).toBe(true);
    expect(readsDark('#1D4ED8')).toBe(false);
    expect(readsDark('var(--color-info)')).toBeNull();
  });
});

describe('buildChartModel', () => {
  it('lays more than eight apps down, most critical first, ten of a long list on Auto', () => {
    const model = buildChartModel(DATASET, settings());

    expect(model.horizontal).toBe(true);

    expect(model.items.map((item) => item.label).slice(0, 3)).toEqual([
      'com.demo.news',
      'com.demo.travel',
      'com.demo.fitness',
    ]);

    expect(model.items).toHaveLength(11);
    expect(model.domainMax).toBe(25);

    const many = { ...DATASET, items: [...DATASET.items, ...DATASET.items] };

    expect(buildChartModel(many, settings()).items).toHaveLength(10);
    expect(buildChartModel(many, settings({ top: 'all' })).items).toHaveLength(22);
  });

  it('sorts by total, hides series and stacks to 100%', () => {
    const largest = buildChartModel(DATASET, settings({ sort: 'largest' }));

    expect(largest.items[0]?.label).toBe('com.appknox.mfva');

    const withoutLow = buildChartModel(DATASET, settings({ hidden: ['Low'] }));

    expect(withoutLow.visible.map((series) => series.key)).toEqual(['Critical', 'High', 'Medium']);
    expect(withoutLow.items.find((item) => item.label === 'com.demo.news')?.total).toBe(16);

    const percent = buildChartModel(DATASET, settings({ stack100: true }));

    expect(percent.percent).toBe(true);
    expect(percent.domainMax).toBe(100);
    expect(percent.valTitle).toBe('Share of findings');
  });

  it('keeps a line for unordered data as stacked, and a log scale off for stacked bars', () => {
    expect(buildChartModel(DATASET, settings({ type: 'line' })).type).toBe('stacked');
    expect(buildChartModel(DATASET, settings({ log: true })).log).toBe(false);
    expect(buildChartModel(DATASET, settings({ type: 'grouped', log: true })).log).toBe(true);
  });

  it('falls back to the automatic range when the maximum is not above the minimum', () => {
    const model = buildChartModel(DATASET, settings({ min: '10', max: '5' }));

    expect(model.rangeError).toBe(true);
    expect(model.domainMax).toBe(25);
    expect(buildChartModel(DATASET, settings({ max: '30' })).domainMax).toBe(30);
  });
});

describe('buildChartLayout and buildChartRows', () => {
  it('gives lying bars 32px rows with a 210px label column, and each stacked bar its segments and total', () => {
    const model = buildChartModel(DATASET, settings());
    const layout = buildChartLayout(model, settings(), 1000);
    const [news] = buildChartRows(model, settings(), layout);

    expect(layout).toMatchObject({ left: 210, rowH: 32, plotW: 738, plotH: 352 });
    expect(news?.parts.map((part) => part.text)).toEqual(['6', '7', '3', '7']);
    expect(news?.parts[0]?.h).toBe(19);

    expect(news?.end).toEqual({
      x: 210 + (23 / 25) * 738 + 8,
      y: news?.center ? news.center + 4.5 : 0,
    });

    expect(news?.label).toBe('com.demo.news iOS: 6 Critical, 7 High, 3 Medium, 7 Low');
  });

  it('hides the value of a horizontal stacked segment too narrow for it, so labels never overlap', () => {
    const [first] = DATASET.items;

    const dataset = {
      ...DATASET,
      items: [
        { ...first!, values: { Critical: 40000, High: 2744, Medium: 3, Low: 0 }, total: 42747 },
      ],
    };

    const lying = settings({ type: 'horizontal' });
    const model = buildChartModel(dataset, lying);
    const [row] = buildChartRows(model, lying, buildChartLayout(model, lying, 1000));

    // 2,744 spans about 47px here, narrower than its text.
    expect(row?.parts.map((part) => part.text)).toEqual(['40,000', '', '']);
  });

  it('stands a short list up in a 340px plot, and writes grouped values past each bar', () => {
    const few = { ...DATASET, items: DATASET.items.slice(0, 4) };
    const model = buildChartModel(few, settings({ type: 'grouped' }));
    const layout = buildChartLayout(model, settings(), 800);
    const [first] = buildChartRows(model, settings({ type: 'grouped' }), layout);

    expect(model.horizontal).toBe(false);
    expect(layout.H).toBe(340);
    expect(first?.parts.map((part) => part.outside)).toEqual(['6', '7', '3', '7']);
    expect(first?.end).toBeNull();
  });
});

describe('horizontal, area and bar-and-line', () => {
  const few = { ...DATASET, items: DATASET.items.slice(0, 3) };

  it('lies a horizontal chart down even with few categories, in 32px rows', () => {
    const model = buildChartModel(few, settings({ type: 'horizontal' }));
    const layout = buildChartLayout(model, settings({ type: 'horizontal' }), 800);

    expect(model).toMatchObject({ horizontal: true, stacked: true, lines: false });
    expect(layout).toMatchObject({ left: 210, rowH: 32, plotH: 96 });
  });

  it('draws an area as lines with a fill, stacked when there are several series, over data in order', () => {
    const ordered = { ...few, ordered: true };
    const model = buildChartModel(ordered, settings({ type: 'area' }));

    const single = buildChartModel(
      ordered,
      settings({ type: 'area', hidden: ['High', 'Medium', 'Low'] })
    );

    expect(model).toMatchObject({ lines: true, horizontal: false, stacked: true, type: 'area' });
    expect(single.stacked).toBe(false);

    expect(model.domainMax).toBeGreaterThanOrEqual(
      Math.max(...model.items.map((item) => item.total))
    );

    expect(buildChartModel(few, settings({ type: 'area' })).type).toBe('stacked');
  });

  it('gives bars and a line a scale of their own for two panels, and never lies the bars down', () => {
    const measures = ['bars', 'line'].map((key, index) => ({
      ...SEVERITIES[index]!,
      key,
      label: key,
      locked: false,
    }));

    const dataset: ChartDataset = {
      ...DATASET,
      series: measures,
      items: Array.from({ length: 10 }, (_, index) => ({
        label: `c${index}`,
        sub: '',
        values: { bars: 10, line: 1000 },
      })),
    };

    const model = buildChartModel(dataset, settings({ type: 'bar_line' }));
    const layout = buildChartLayout(model, settings({ type: 'bar_line' }), 800);
    const [first] = buildChartRows(model, settings({ type: 'bar_line' }), layout);

    expect(model).toMatchObject({ combo: true, horizontal: false, domainMax: 10 });
    expect(model.comboBar?.key).toBe('bars');
    expect(model.comboLine?.key).toBe('line');
    expect(model.lineScale?.ticks.at(-1)).toBe(1000);
    expect(layout.right).toBe(18);
    expect(first?.parts).toEqual([]);
  });
});

describe('single series bars', () => {
  const toned: ChartDataset = {
    ordered: false,
    xTitle: 'Severity',
    yTitle: 'Findings',
    noun: 'severities',
    series: [
      { key: 'n', label: 'Findings', color: 'var(--color-info)', darkText: false, locked: false },
    ],
    items: [
      {
        label: 'Critical',
        sub: '',
        values: { n: 4 },
        color: 'var(--color-severity-critical)',
        darkText: false,
      },
      {
        label: 'Medium',
        sub: '',
        values: { n: 2 },
        color: 'var(--color-severity-medium)',
        darkText: true,
      },
      { label: 'Other', sub: '', values: { n: 1 } },
    ],
  };

  const colors = (dataset: ChartDataset, patch: Partial<ChartSettings> = {}) => {
    const model = buildChartModel(dataset, settings({ type: 'stacked', ...patch }));

    return buildChartRows(model, settings(), buildChartLayout(model, settings(), 600)).map((row) =>
      row.parts.map((part) => [part.color, part.dark])
    );
  };

  it("draws each bar in its category's colour, and the series' colour where it has none", () => {
    expect(colors(toned)).toEqual([
      [['var(--color-severity-critical)', false]],
      [['var(--color-severity-medium)', true]],
      [['var(--color-info)', false]],
    ]);
  });

  it('draws grouped bars the same way', () => {
    expect(colors(toned, { type: 'grouped' })[1]).toEqual([['var(--color-severity-medium)', true]]);
  });

  it("keeps a colour the reader picked for the series over the categories' tones", () => {
    expect(colors(toned, { colors: { n: '#336699' } })[0]).toEqual([['#336699', false]]);
  });

  it('keeps series colours when several series are shown', () => {
    const two: ChartDataset = {
      ...toned,
      series: [
        ...toned.series,
        { key: 'm', label: 'Fixed', color: 'var(--color-success)', darkText: false, locked: false },
      ],
    };

    expect(colors(two)[0]).toEqual([['var(--color-info)', false]]);
  });
});

describe('number formats and scales at their edges', () => {
  it('steps ticks by one for small maximums', () => {
    expect(niceTicks(5)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('reads an emptied multiplier as 1 and writes millions compactly', () => {
    expect(makeFormatter(settings({ multiply: '' }), false)(7)).toBe('7');
    expect(makeFormatter(settings({ compact: true }), false)(2_500_000)).toBe('2.5M');
  });

  it('picks white text on a dark colour', () => {
    expect(readsDark('#000000')).toBe(false);
    expect(readsDark(undefined)).toBeNull();
  });
});

describe('buildChartModel settings', () => {
  const measures: ChartDataset = {
    ...DATASET,
    series: [
      { key: 'bars', label: 'Bars', color: '#336699', darkText: false, locked: false },
      { key: 'line', label: 'Line', color: '#993366', darkText: false, locked: false },
    ],
    items: [
      { label: 'a', sub: '', values: { bars: 4, line: 40 } },
      { label: 'b', sub: '', values: { line: 10 } },
      { label: 'c', sub: '', values: { bars: 9 } },
    ],
  };

  it('puts the smallest totals first when sorted by smallest', () => {
    const model = buildChartModel(DATASET, settings({ sort: 'smallest' }));
    const totals = model.items.map((item) => item.total);

    expect(totals).toEqual([...totals].sort((a, b) => a - b));
  });

  it('shows the chosen number of categories', () => {
    expect(buildChartModel(DATASET, settings({ top: '10' })).items).toHaveLength(10);
  });

  it('starts the value axis at the minimum of the range and ignores a minimum that is not a number', () => {
    const model = buildChartModel(DATASET, settings({ min: '5' }));

    expect(model.pos(5)).toBe(0);
    expect(model.pos(model.domainMax)).toBe(1);
    expect(buildChartModel(DATASET, settings({ min: 'x' })).pos(0)).toBe(0);
  });

  it('draws every value at the start of an axis whose minimum is its end', () => {
    const model = buildChartModel(DATASET, settings({ min: '25' }));

    expect(model.domainMax).toBe(25);
    expect(model.pos(10)).toBe(0);
    expect(model.pos(30)).toBe(0);
  });

  it('places values on a log scale for grouped bars', () => {
    const model = buildChartModel(DATASET, settings({ type: 'grouped', log: true }));

    expect(model.pos(0)).toBe(0);
    expect(model.pos(9)).toBeCloseTo(Math.log10(10) / Math.log10(1 + model.domainMax));
  });

  it('draws a goal line at its value and takes the axis past it', () => {
    const model = buildChartModel(DATASET, settings({ goalOn: true, goalValue: '40' }));

    expect(model.goal).toBe(40);
    expect(model.domainMax).toBeGreaterThanOrEqual(40);
    expect(model.ranking).toBe(false);
  });

  it('scales a ranking with nothing in it to one', () => {
    const empty: ChartDataset = {
      ...measures,
      series: measures.series.slice(0, 1),
      items: Array.from({ length: 9 }, (_, at) => ({ label: `c${at}`, sub: '', values: {} })),
    };

    const model = buildChartModel(empty, settings());

    expect(model.ranking).toBe(true);
    expect(model.domainMax).toBe(1);
    expect(model.pos(0)).toBe(0);
  });

  it('draws bars and a line with a missing value as zero, and no bars when the bar series is hidden', () => {
    const combo = buildChartModel(measures, settings({ type: 'bar_line' }));

    expect(combo.domainMax).toBe(10);
    expect(combo.lineScale?.pos(20)).toBe(0.5);

    const lineOnly = buildChartModel(measures, settings({ type: 'bar_line', hidden: ['bars'] }));

    expect(lineOnly.comboBar).toBeNull();
    expect(lineOnly.domainMax).toBe(1);

    const barsOnly = buildChartModel(measures, settings({ type: 'bar_line', hidden: ['line'] }));

    expect(barsOnly.comboLine).toBeNull();
    expect(barsOnly.lineScale?.ticks).toEqual([0, 1]);
  });

  it('names a 100% axis with a dash when the measure has no name', () => {
    const untitled = { ...DATASET, yTitle: '' };

    expect(buildChartModel(untitled, settings({ stack100: true })).valTitle).toBe(
      akMT('reportModule.view.shareOf', { measure: '—' })
    );
  });
});
