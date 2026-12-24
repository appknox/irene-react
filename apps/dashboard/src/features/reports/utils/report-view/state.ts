import type { ApiReportFilterField, ApiReportPreview } from '@irene/api/services/report';

import type {
  ApiSavedReportColumn,
  ApiSavedReportViewConfig,
} from '@irene/api/services/saved-report';

import {
  LIST_OPERATORS,
  toFilterSections,
  VALUELESS_OPERATORS,
  type FilterCondition,
} from './filter-conditions';

export {
  REPORT_FILTER_SECTION,
  canExpressJoins,
  fromFilterSections,
  getFilterOperators,
  toFilterSections,
  type FilterCondition,
  type FilterJoin,
  type FilterOperator,
} from './filter-conditions';

/** A column as the view holds it: in the view's order, shown or hidden. */
export interface ViewColumn {
  field: string;
  label: string;
  type: string;
  selected: boolean;
}

/**
 * The view's columns: the saved order and selection when the view names its
 * columns, the report's defaults otherwise. A saved name the report no longer
 * has is dropped; a report column the view does not name follows, hidden.
 *
 * @param columns - Every column the report can show, in the report's order.
 * @param viewConfig - The saved view settings, if any.
 * @returns The view's columns.
 */
export function buildViewColumns(
  columns: ApiSavedReportColumn[],
  viewConfig?: ApiSavedReportViewConfig | null
): ViewColumn[] {
  const toView = (column: ApiSavedReportColumn, selected: boolean): ViewColumn => ({
    field: column.field,
    label: column.label,
    type: column.type,
    selected,
  });

  const named = viewConfig?.columns;

  if (!named) {
    const anyDefault = columns.some((column) => column.is_default);

    return columns.map((column) => toView(column, anyDefault ? column.is_default : true));
  }

  const byField = new Map(columns.map((column) => [column.field, column]));

  const shown = named.flatMap((field) => {
    const column = byField.get(field);

    return column ? [toView(column, true)] : [];
  });

  const shownFields = new Set(shown.map((column) => column.field));

  return [
    ...shown,
    ...columns.filter((column) => !shownFields.has(column.field)).map((c) => toView(c, false)),
  ];
}

/**
 * The view settings to save: the shown columns in order, the filters, and each
 * chart's Customize settings by chart id.
 *
 * @param columns - The view's columns.
 * @param filters - The view's conditions.
 * @param charts - The Customize settings to keep, by chart id.
 * @returns The view_config Luna stores.
 */
export function toViewConfig(
  columns: ViewColumn[],
  filters: FilterCondition[],
  charts: SavedCharts = {}
): ApiSavedReportViewConfig {
  return {
    version: 1,
    columns: columns.filter((column) => column.selected).map((column) => column.field),
    filters: toFilterSections(filters),
    charts,
  };
}

/**
 * The charts the report can draw: those with rows to plot. A chart over no rows
 * is left out, so a report whose only chart is empty reads as a table.
 *
 * @param preview - The report's preview, if it has loaded.
 * @returns The drawable charts, in the order the report gave them.
 */
export function drawableCharts(preview: Pick<ApiReportPreview, 'charts'> | undefined) {
  return (preview?.charts ?? []).filter((chart) => chart.data.length > 0);
}

/** Each chart's saved Customize settings, by chart id. */
export type SavedCharts = NonNullable<ApiSavedReportViewConfig['charts']>;

/** What differs between a saved view and the one on screen. */
export interface ViewChanges {
  hiddenColumns: number;
  shownColumns: number;
  reordered: boolean;
  filtersChanged: boolean;
  chartChanged: boolean;
}

/** The charts' settings in an order that does not depend on which was changed first. */
const _sortedKeys = (charts: SavedCharts = {}) =>
  Object.entries(charts).sort(([a], [b]) => a.localeCompare(b));

/**
 * What changed since the view was saved, for the status chip and the save drawer.
 *
 * @param saved - The view as saved.
 * @param current - The view on screen.
 * @returns The changes; none when nothing differs.
 */
export function describeViewChanges(
  saved: { columns: ViewColumn[]; filters: FilterCondition[]; charts?: SavedCharts },
  current: { columns: ViewColumn[]; filters: FilterCondition[]; charts?: SavedCharts }
): ViewChanges {
  const savedShown = saved.columns.filter((c) => c.selected).map((c) => c.field);
  const currentShown = current.columns.filter((c) => c.selected).map((c) => c.field);
  const savedSet = new Set(savedShown);
  const currentSet = new Set(currentShown);
  const kept = currentShown.filter((field) => savedSet.has(field));

  return {
    hiddenColumns: savedShown.filter((field) => !currentSet.has(field)).length,
    shownColumns: currentShown.filter((field) => !savedSet.has(field)).length,
    reordered: kept.join('\n') !== savedShown.filter((field) => currentSet.has(field)).join('\n'),
    filtersChanged:
      JSON.stringify(toFilterSections(saved.filters)) !==
      JSON.stringify(toFilterSections(current.filters)),
    chartChanged:
      JSON.stringify(_sortedKeys(saved.charts)) !== JSON.stringify(_sortedKeys(current.charts)),
  };
}

/**
 * Whether anything changed.
 *
 * @param changes - What describeViewChanges found.
 * @returns True when the view on screen is not the saved one.
 */
export const hasViewChanges = (changes: ViewChanges) =>
  changes.hiddenColumns > 0 ||
  changes.shownColumns > 0 ||
  changes.reordered ||
  changes.filtersChanged ||
  changes.chartChanged;

/**
 * A name for a new saved report that no saved report has yet: the name itself,
 * or the name with " (2)", " (3)" and so on, as the design does.
 *
 * @param name - The name wanted.
 * @param taken - The names already used, compared without regard to case.
 * @param maxLength - The longest name Luna keeps.
 * @returns A free name.
 */
export function getFreeReportName(name: string, taken: string[], maxLength: number): string {
  const used = new Set(taken.map((value) => value.toLowerCase()));
  const base = name.trim().slice(0, maxLength);

  if (!used.has(base.toLowerCase())) {
    return base;
  }

  for (let copy = 2; ; copy += 1) {
    const suffix = ` (${copy})`;
    const candidate = `${base.slice(0, maxLength - suffix.length)}${suffix}`;

    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
}

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);

/** A text input's value as the column holds it: numbers for a number column, trimmed text otherwise. */
const _typed = (value: string | number | null, field: ApiReportFilterField) => {
  if (typeof value !== 'string') {
    return value;
  }

  if (NUMBER_TYPES.has(field.type) && value.trim() !== '') {
    const number = Number(value);

    return Number.isNaN(number) ? value : number;
  }

  return value;
};

/** A range's end as sent: typed as the column holds it, or null (open) when left empty. */
const _rangeEnd = (end: string | number | null, field: ApiReportFilterField) =>
  end === '' ? null : _typed(end, field);

/**
 * The value a condition sends, typed as the column holds it: Luna compares
 * numbers with numbers, so a number column's text input is sent as a number.
 * "Exists" sends no value and "does not exist" sends `true`, which is what Luna reads; a range sends its low and high
 * end, a missing end as null (open).
 *
 * @param condition - The condition as typed.
 * @param field - The column it filters.
 * @returns The condition ready to send.
 */
export function normaliseCondition(
  condition: FilterCondition,
  field: ApiReportFilterField
): FilterCondition {
  if (VALUELESS_OPERATORS.has(condition.operator)) {
    return { ...condition, value: condition.operator === 'exists' ? null : true };
  }

  if (condition.operator === 'range') {
    const [low = null, high = null] = Array.isArray(condition.value) ? condition.value : [];

    return { ...condition, value: [_rangeEnd(low, field), _rangeEnd(high, field)] };
  }

  if (Array.isArray(condition.value)) {
    return { ...condition, value: condition.value.map((item) => _typed(item, field)) };
  }

  if (field.type === 'boolean' && typeof condition.value === 'string') {
    return { ...condition, value: condition.value === 'true' };
  }

  if (typeof condition.value === 'string') {
    const value = _typed(condition.value, field);

    return value === condition.value ? condition : { ...condition, value };
  }

  return condition;
}

/**
 * Whether a condition has what it needs to filter.
 *
 * @param condition - The condition.
 * @returns False for a missing value, an empty list for any of / none of, or a range with neither end.
 */
export function isConditionComplete(condition: FilterCondition): boolean {
  if (VALUELESS_OPERATORS.has(condition.operator)) {
    return true;
  }

  if (condition.operator === 'range') {
    return (
      Array.isArray(condition.value) &&
      condition.value.some((end) => end !== null && end !== undefined && end !== '')
    );
  }

  if (LIST_OPERATORS.has(condition.operator) || Array.isArray(condition.value)) {
    return Array.isArray(condition.value) && condition.value.length > 0;
  }

  return condition.value !== null && condition.value !== '';
}
