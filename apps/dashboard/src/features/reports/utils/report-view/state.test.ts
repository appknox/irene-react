import { describe, expect, it } from 'vitest';

import { buildReportPreview } from '@tests/factories';
import type { ApiReportFilterField } from '@irene/api/services/report';
import type { ApiSavedReportColumn } from '@irene/api/services/saved-report';

import {
  buildViewColumns,
  canExpressJoins,
  describeViewChanges,
  drawableCharts,
  fromFilterSections,
  getFilterOperators,
  getFreeReportName,
  hasViewChanges,
  isConditionComplete,
  normaliseCondition,
  toFilterSections,
  toViewConfig,
  type FilterCondition,
} from './state';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'app', label: 'App', type: 'string', is_default: true },
  { field: 'severity', label: 'Severity', type: 'string', is_default: true },
  { field: 'findings', label: 'Findings', type: 'integer', is_default: true },
  { field: 'id', label: 'ID', type: 'integer', is_default: false },
];

const field = (overrides: Partial<ApiReportFilterField>): ApiReportFilterField => ({
  field: 'x',
  label: 'X',
  type: 'string',
  is_nullable: false,
  ...overrides,
});

const shown = (columns: ReturnType<typeof buildViewColumns>) =>
  columns.filter((column) => column.selected).map((column) => column.field);

describe('getFilterOperators', () => {
  it('offers the comparisons each kind of column allows, default first', () => {
    const everyone = ['eq', 'neq', 'in', 'not_in', 'exists'];
    const compare = ['gt', 'gte', 'lt', 'lte'];
    const text = ['contains', 'icontains', 'startswith', 'endswith'];

    expect(getFilterOperators(field({ type: 'string' }))).toEqual([...everyone, ...text]);

    expect(getFilterOperators(field({ type: 'string', is_nullable: true }))).toEqual([
      ...everyone,
      'isnull',
      ...text,
    ]);

    expect(getFilterOperators(field({ type: 'integer' }))).toEqual([...everyone, ...compare]);

    expect(getFilterOperators(field({ type: 'float', is_nullable: true }))).toEqual([
      ...everyone,
      'isnull',
      ...compare,
    ]);

    expect(getFilterOperators(field({ type: 'datetime' }))).toEqual([
      ...everyone,
      ...compare,
      'range',
    ]);

    expect(getFilterOperators(field({ type: 'boolean' }))).toEqual(['eq', 'neq', 'exists']);

    expect(getFilterOperators(field({ type: 'boolean', is_nullable: true }))).toEqual([
      'eq',
      'neq',
      'isnull',
      'exists',
    ]);
  });

  it('keeps a column with fixed values to the comparisons that suit a pick list', () => {
    expect(getFilterOperators(field({ choices: [{ value: 'High', label: 'High' }] }))).toEqual([
      'eq',
      'neq',
      'in',
      'not_in',
      'exists',
    ]);
  });
});

describe('buildViewColumns', () => {
  it('shows the report’s defaults when nothing was saved', () => {
    expect(shown(buildViewColumns(COLUMNS))).toEqual(['app', 'severity', 'findings']);
  });

  it('shows every column when none is a default', () => {
    const columns = COLUMNS.map((column) => ({ ...column, is_default: false }));

    expect(shown(buildViewColumns(columns))).toHaveLength(4);
  });

  it('follows the saved order, drops names the report lost and keeps the rest hidden', () => {
    const columns = buildViewColumns(COLUMNS, { columns: ['findings', 'gone', 'app'] });

    expect(columns.map((column) => column.field)).toEqual(['findings', 'app', 'severity', 'id']);
    expect(shown(columns)).toEqual(['findings', 'app']);
  });
});

describe('filter sections', () => {
  const filters: FilterCondition[] = [
    { field: 'severity', operator: 'in', value: ['High'] },
    { field: 'findings', operator: 'gte', value: 2 },
  ];

  it('round-trips the conditions', () => {
    expect(fromFilterSections(toFilterSections(filters))).toEqual(filters);
  });

  it('sends no section without conditions', () => {
    expect(toFilterSections([])).toEqual([]);
  });

  it('reads plain values as "is"', () => {
    expect(fromFilterSections([{ id: 'report', filter_details: { severity: 'High' } }])).toEqual([
      { field: 'severity', operator: 'eq', value: 'High' },
    ]);

    expect(fromFilterSections(undefined)).toEqual([]);
  });

  it('sends conditions joined by OR as Luna’s OR group, and reads the group back', () => {
    const joined: FilterCondition[] = [
      { field: 'platform', operator: 'in', value: ['Android'] },
      { field: 'findings', operator: 'gt', value: 5, join: 'or' },
    ];

    expect(toFilterSections(joined)).toEqual([
      {
        id: 'report',
        filter_details: {
          OR: {
            platform: { operator: 'in', value: ['Android'] },
            findings: { operator: 'gt', value: 5 },
          },
        },
      },
    ]);

    expect(fromFilterSections(toFilterSections(joined))).toEqual(joined);
  });

  it('round-trips an AND run inside an OR, and NOT conditions', () => {
    const joined: FilterCondition[] = [
      { field: 'a', operator: 'eq', value: 1 },
      { field: 'b', operator: 'eq', value: 2 },
      { field: 'c', operator: 'eq', value: 3, join: 'or' },
      { field: 'd', operator: 'neq', value: 4, join: 'not' },
    ];

    expect(toFilterSections(joined)[0].filter_details).toEqual({
      OR: {
        AND: { a: { operator: 'eq', value: 1 }, b: { operator: 'eq', value: 2 } },
        c: { operator: 'eq', value: 3 },
      },
      NOT: { d: { operator: 'neq', value: 4 } },
    });

    expect(fromFilterSections(toFilterSections(joined))).toEqual(joined);
  });

  it('reads an OR group saved elsewhere, with its operators, as conditions joined by OR', () => {
    expect(
      fromFilterSections([
        {
          id: 'report',
          filter_details: {
            OR: {
              platform: { operator: 'in', value: ['Android'] },
              findings: { operator: 'range', value: [1, 9] },
            },
          },
        },
      ])
    ).toEqual([
      { field: 'platform', operator: 'in', value: ['Android'] },
      { field: 'findings', operator: 'range', value: [1, 9], join: 'or' },
    ]);
  });

  it('says which joins the format can express: only one OR run may hold several conditions', () => {
    const c = (field: string, join?: 'or' | 'not'): FilterCondition => ({
      field,
      operator: 'eq',
      value: 1,
      join,
    });

    expect(canExpressJoins([c('a'), c('b'), c('c', 'or')])).toBe(true);
    expect(canExpressJoins([c('a'), c('b'), c('c', 'or'), c('d')])).toBe(false);
  });

  it('counts a changed join as a changed filter', () => {
    const columns = buildViewColumns(COLUMNS);

    const and: FilterCondition[] = [
      { field: 'a', operator: 'eq', value: 1 },
      { field: 'b', operator: 'eq', value: 2 },
    ];

    const or = [and[0], { ...and[1], join: 'or' as const }];

    expect(
      describeViewChanges({ columns, filters: and }, { columns, filters: or }).filtersChanged
    ).toBe(true);
  });
});

describe('condition values', () => {
  it('sends no value for exists, true for does not exist, a list typed to the column, and a range with open ends', () => {
    const numbers = field({ type: 'integer' });

    expect(
      normaliseCondition({ field: 'f', operator: 'exists', value: true }, numbers).value
    ).toBeNull();

    expect(normaliseCondition({ field: 'f', operator: 'isnull', value: null }, numbers).value).toBe(
      true
    );

    expect(
      normaliseCondition({ field: 'f', operator: 'in', value: ['1', '2'] }, numbers).value
    ).toEqual([1, 2]);

    expect(
      normaliseCondition({ field: 'f', operator: 'range', value: ['3', ''] }, numbers).value
    ).toEqual([3, null]);

    expect(
      normaliseCondition({ field: 'f', operator: 'eq', value: 'true' }, field({ type: 'boolean' }))
        .value
    ).toBe(true);
  });

  it('sends a range typed to the column, an empty low end as open and a missing range as open both ways', () => {
    const numbers = field({ type: 'integer' });

    expect(
      normaliseCondition({ field: 'f', operator: 'range', value: ['', '5'] }, numbers).value
    ).toEqual([null, 5]);

    expect(
      normaliseCondition({ field: 'f', operator: 'range', value: [2, null] }, numbers).value
    ).toEqual([2, null]);

    expect(
      normaliseCondition({ field: 'f', operator: 'range', value: '7' }, numbers).value
    ).toEqual([null, null]);
  });

  it('needs a value, a non-empty list, or one end of a range', () => {
    expect(isConditionComplete({ field: 'f', operator: 'exists', value: null })).toBe(true);
    expect(isConditionComplete({ field: 'f', operator: 'not_in', value: [] })).toBe(false);
    expect(isConditionComplete({ field: 'f', operator: 'range', value: ['', ''] })).toBe(false);
    expect(isConditionComplete({ field: 'f', operator: 'range', value: ['', '5'] })).toBe(true);
  });
});

describe('toViewConfig', () => {
  it('saves the shown columns in order and the filters', () => {
    const columns = buildViewColumns(COLUMNS, { columns: ['findings', 'app'] });

    expect(toViewConfig(columns, [{ field: 'app', operator: 'eq', value: 'x' }])).toEqual({
      version: 1,
      columns: ['findings', 'app'],
      filters: [{ id: 'report', filter_details: { app: { operator: 'eq', value: 'x' } } }],
      charts: {},
    });
  });

  it('saves every chart’s settings by chart id and has no chart key', () => {
    const config = toViewConfig(buildViewColumns(COLUMNS), [], {
      c1: { type: 'grouped' },
      c2: { legend: 'off' },
    });

    expect(config.charts).toEqual({ c1: { type: 'grouped' }, c2: { legend: 'off' } });
    expect(config).not.toHaveProperty('chart');
  });
});

describe('describeViewChanges', () => {
  const saved = { columns: buildViewColumns(COLUMNS), filters: [] };

  it('finds nothing when nothing changed', () => {
    expect(hasViewChanges(describeViewChanges(saved, saved))).toBe(false);
  });

  it('notices changed chart settings, and none when both are unset', () => {
    expect(
      describeViewChanges(saved, { ...saved, charts: { c1: { type: 'grouped' } } }).chartChanged
    ).toBe(true);

    expect(
      describeViewChanges(saved, { ...saved, charts: { c2: { legend: 'off' } } }).chartChanged
    ).toBe(true);

    expect(describeViewChanges({ ...saved, charts: {} }, saved).chartChanged).toBe(false);
  });

  it('finds no chart change when the same charts were set in another order', () => {
    expect(
      describeViewChanges(
        { ...saved, charts: { c1: { type: 'grouped' }, c2: { legend: 'off' } } },
        { ...saved, charts: { c2: { legend: 'off' }, c1: { type: 'grouped' } } }
      ).chartChanged
    ).toBe(false);
  });

  it('counts hidden and shown columns, a new order and changed filters', () => {
    const current = {
      columns: buildViewColumns(COLUMNS, { columns: ['findings', 'app', 'id'] }),
      filters: [{ field: 'app', operator: 'eq' as const, value: 'x' }],
    };

    expect(describeViewChanges(saved, current)).toEqual({
      hiddenColumns: 1,
      shownColumns: 1,
      reordered: true,
      filtersChanged: true,
      chartChanged: false,
    });
  });
});

describe('getFreeReportName', () => {
  it('keeps a free name and numbers a taken one, ignoring case', () => {
    expect(getFreeReportName('Apps', ['Other'], 80)).toBe('Apps');
    expect(getFreeReportName('Apps', ['apps'], 80)).toBe('Apps (2)');
    expect(getFreeReportName('Apps', ['Apps', 'Apps (2)'], 80)).toBe('Apps (3)');
  });

  it('stays within the length limit', () => {
    const long = 'x'.repeat(80);

    expect(getFreeReportName(long, [long], 80)).toHaveLength(80);
  });
});

describe('conditions', () => {
  it('sends numbers as numbers for number columns', () => {
    expect(
      normaliseCondition({ field: 'f', operator: 'gte', value: '3' }, field({ type: 'integer' }))
        .value
    ).toBe(3);

    expect(
      normaliseCondition({ field: 'f', operator: 'eq', value: 'abc' }, field({ type: 'integer' }))
        .value
    ).toBe('abc');

    expect(normaliseCondition({ field: 'f', operator: 'eq', value: '3' }, field({})).value).toBe(
      '3'
    );

    expect(
      normaliseCondition({ field: 'f', operator: 'isnull', value: null }, field({})).value
    ).toBe(true);
  });

  it('knows when a condition is ready', () => {
    expect(isConditionComplete({ field: 'f', operator: 'eq', value: '' })).toBe(false);
    expect(isConditionComplete({ field: 'f', operator: 'in', value: [] })).toBe(false);
    expect(isConditionComplete({ field: 'f', operator: 'isnull', value: null })).toBe(true);
    expect(isConditionComplete({ field: 'f', operator: 'eq', value: false })).toBe(true);
  });
});

describe('drawableCharts', () => {
  it('has no charts before the preview loads', () => {
    expect(drawableCharts(undefined)).toEqual([]);
  });

  it('leaves out a chart with no rows to plot', () => {
    const preview = buildReportPreview();
    const [drawn] = preview.charts;
    const empty = drawn && { ...drawn, id: 'empty', data: [] };

    expect(
      drawableCharts({ charts: [drawn, empty].filter((chart) => chart !== undefined) })
    ).toEqual([drawn]);
  });
});
