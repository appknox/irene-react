import { akMT } from '@irene/translations/intl';
import type { ApiReportFilterField } from '@irene/api/services/report';

import { LIST_OPERATORS, type FilterCondition } from './filter-conditions';

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);

/** The operators that compare a value as a number, which then has to be one. */
const NUMERIC_OPERATORS = new Set<FilterCondition['operator']>([
  'gt',
  'gte',
  'lt',
  'lte',
  'range',
  ...LIST_OPERATORS,
]);

const _isNotNumber = (value: unknown) =>
  typeof value === 'string' && value.trim() !== '' && Number.isNaN(Number(value));

/**
 * Why a condition's value cannot be used, if it cannot: a comparison, a range
 * or a list on a numeric column needs numbers.
 *
 * @param field - The column filtered.
 * @param condition - The condition being edited.
 * @returns The message to show, or null when the value is fine.
 */
export function getFilterValueError(
  field: ApiReportFilterField,
  condition: FilterCondition
): string | null {
  const values = Array.isArray(condition.value) ? condition.value : [condition.value];

  if (
    NUMBER_TYPES.has(field.type) &&
    NUMERIC_OPERATORS.has(condition.operator) &&
    values.some(_isNotNumber)
  ) {
    return akMT('reportModule.view.enterNumber');
  }

  return null;
}
