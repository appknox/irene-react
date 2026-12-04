import type { ApiReportFilterField } from '@irene/api/services/report';
import type { ApiReportFilterSection } from '@irene/api/services/saved-report';

/** The id of the one filter section Luna offers: the report's own columns. */
export const REPORT_FILTER_SECTION = 'report';

/** The comparisons Luna's preview applies (`_match_condition`). */
export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'not_in'
  | 'contains'
  | 'icontains'
  | 'startswith'
  | 'endswith'
  | 'range'
  | 'exists'
  | 'isnull';

/**
 * How a condition joins the one before it: and (the default, left out when
 * saved), or (either may match), or not (the condition must not match).
 */
export type FilterJoin = 'and' | 'or' | 'not';

/** One filter condition: a column, how to compare, and what to compare with. */
export interface FilterCondition {
  field: string;
  operator: FilterOperator;
  /** A list for any of, none of and a range (its low and high end); a flag-less operator has none. */
  value: string | number | boolean | (string | number | null)[] | null;
  /** How it joins the condition before it; the first condition has no join. */
  join?: FilterJoin;
}

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);
const DATE_TYPES = new Set(['datetime', 'date']);

/** The operators that take a list of values. */
export const LIST_OPERATORS = new Set<FilterOperator>(['in', 'not_in']);

/** The operators that need no value from the reader. */
export const VALUELESS_OPERATORS = new Set<FilterOperator>(['exists', 'isnull']);

/**
 * The comparisons a column offers, as Irene's filter lists them by column
 * type: every column can be equal, not equal, any of, none of or exist; a
 * nullable one can also be empty; numbers and dates compare with greater and
 * less than; dates add a range; text adds contains, contains (any case), starts
 * with and ends with. A column with fixed values (an enum, a boolean) is picked
 * from, so it keeps to the comparisons that make sense for a pick list.
 *
 * @param field - The filter field.
 * @returns The operators, the default first.
 */
export function getFilterOperators(field: ApiReportFilterField): FilterOperator[] {
  const empty: FilterOperator[] = field.is_nullable ? ['isnull'] : [];

  if (field.type === 'boolean') {
    return ['eq', 'neq', ...empty, 'exists'];
  }

  if (field.choices?.length) {
    return ['eq', 'neq', 'in', 'not_in', 'exists', ...empty];
  }

  const compares: FilterOperator[] =
    NUMBER_TYPES.has(field.type) || DATE_TYPES.has(field.type) ? ['gt', 'gte', 'lt', 'lte'] : [];

  const base: FilterOperator[] = ['eq', 'neq', 'in', 'not_in', 'exists', ...empty, ...compares];

  if (DATE_TYPES.has(field.type)) {
    return [...base, 'range'];
  }

  if (NUMBER_TYPES.has(field.type)) {
    return base;
  }

  return [...base, 'contains', 'icontains', 'startswith', 'endswith'];
}

const LOGICAL_KEYS = ['AND', 'OR', 'NOT'] as const;

const _isCondition = (
  value: unknown
): value is { operator: FilterOperator; value: FilterCondition['value'] } =>
  Boolean(value) &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  'operator' in (value as object);

const _toDetail = ({ operator, value }: FilterCondition) => ({ operator, value });

const _dictOf = (conditions: FilterCondition[]) =>
  Object.fromEntries(conditions.map((condition) => [condition.field, _toDetail(condition)]));

/**
 * The conditions split where one is joined by "or": each part is a run of
 * conditions that must all match, and any one part may. Conditions joined by
 * "not" are set aside, as they hold for every part.
 *
 * @param conditions - The conditions in order.
 * @returns The runs, and the conditions that must not match.
 */
function _splitJoins(conditions: FilterCondition[]) {
  const runs: FilterCondition[][] = [];
  const excluded: FilterCondition[] = [];

  conditions.forEach((condition, index) => {
    if (index > 0 && condition.join === 'not') {
      excluded.push(condition);
    } else if (index === 0 || condition.join === 'or' || runs.length === 0) {
      runs.push([condition]);
    } else {
      runs[runs.length - 1].push(condition);
    }
  });

  return { runs, excluded };
}

/**
 * Whether Luna's filter format can say these joins. A group holds each column
 * once, so of the runs joined by "or" only one may hold several conditions
 * (it is sent as the group's AND).
 *
 * @param conditions - The conditions in order, with their joins.
 * @returns False when two runs of an "or" would each need their own AND.
 */
export function canExpressJoins(conditions: FilterCondition[]): boolean {
  const { runs } = _splitJoins(conditions);

  return runs.length < 2 || runs.filter((run) => run.length > 1).length <= 1;
}

/**
 * The filter sections the API takes, from the view's conditions: conditions
 * that all must match sit side by side; with "or" they go in an OR group (a
 * run of "and" conditions in its AND); "not" ones go in a NOT group.
 *
 * @param filters - The conditions, at most one per column.
 * @returns One section holding every condition, or none when there are none.
 */
export function toFilterSections(filters: FilterCondition[]): ApiReportFilterSection[] {
  if (filters.length === 0) {
    return [];
  }

  const { runs, excluded } = _splitJoins(filters);
  const details: Record<string, unknown> = {};

  if (runs.length === 1) {
    Object.assign(details, _dictOf(runs[0]));
  } else {
    details.OR = Object.assign(
      {},
      ...runs.map((run) => (run.length === 1 ? _dictOf(run) : { AND: _dictOf(run) }))
    );
  }

  if (excluded.length > 0) {
    details.NOT = _dictOf(excluded);
  }

  return [{ id: REPORT_FILTER_SECTION, filter_details: details }];
}

/** Marks the first condition of a group as joined by `join`, the rest keeping theirs. */
const _joinedBy = (rows: FilterCondition[], join: FilterJoin): FilterCondition[] =>
  rows.map((row, index) => (index === 0 ? _withJoin(row, join) : row));

/** A condition with its join set; "and" is the default and is left off. */
const _withJoin = (row: FilterCondition, join: FilterJoin): FilterCondition => {
  const rest = { ...row };

  delete rest.join;

  return join === 'and' ? rest : { ...rest, join };
};

/** The conditions of one group of a filter, each joined as the group says. */
function _readGroup(group: Record<string, unknown>, join: FilterJoin): FilterCondition[] {
  return Object.entries(group).flatMap(([key, value]): FilterCondition[] => {
    if ((LOGICAL_KEYS as readonly string[]).includes(key)) {
      return _readLogical(key as (typeof LOGICAL_KEYS)[number], value, join);
    }

    const row: FilterCondition = _isCondition(value)
      ? { field: key, operator: value.operator, value: value.value }
      : { field: key, operator: 'eq', value: value as FilterCondition['value'] };

    return [_withJoin(row, join)];
  });
}

/** The conditions of a nested AND, OR or NOT group. */
function _readLogical(key: (typeof LOGICAL_KEYS)[number], value: unknown, join: FilterJoin) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [];
  }

  const group = value as Record<string, unknown>;

  if (key === 'NOT') {
    return _readGroup(group, 'not');
  }

  return _joinedBy(_readGroup(group, key === 'OR' ? 'or' : 'and'), join);
}

/**
 * The view's conditions from saved filter sections: plain values (`{field:
 * value}`) read as "is", and AND, OR and NOT groups as conditions joined that
 * way. A group beside plain conditions (`x and (a or b)`) reads as the
 * conditions in order, which this list cannot bracket; the list itself never
 * writes that shape.
 *
 * @param sections - The saved sections.
 * @returns The conditions.
 */
export function fromFilterSections(
  sections: ApiReportFilterSection[] | undefined
): FilterCondition[] {
  const rows = (sections ?? []).flatMap((section) => {
    const details = section.filter_details ?? {};

    const plain = Object.fromEntries(
      Object.entries(details).filter(([key]) => !(LOGICAL_KEYS as readonly string[]).includes(key))
    );

    const groups = LOGICAL_KEYS.flatMap((key) =>
      key in details ? _readLogical(key, details[key], 'and') : []
    );

    return [..._readGroup(plain, 'and'), ...groups];
  });

  /* The first condition has nothing before it to join. */
  return rows.map((row, index) => (index === 0 ? _withJoin(row, 'and') : row));
}
