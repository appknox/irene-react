import { akMT } from '@irene/translations/intl';
import type { ApiReportFilterField } from '@irene/api/services/report';

import type { FilterCondition } from './state';

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);

/** The operators that compare a value as a number, which then has to be one. */
const NUMERIC_OPERATORS = new Set<FilterCondition['operator']>(['gt', 'gte', 'lt', 'lte']);

/**
 * Why a condition's value cannot be used, if it cannot: a comparison such as
 * Greater than needs a number on a numeric column.
 *
 * @param field - The column filtered.
 * @param condition - The condition being edited.
 * @returns The message to show, or null when the value is fine.
 */
export function getFilterValueError(
  field: ApiReportFilterField,
  condition: FilterCondition
): string | null {
  const value = condition.value;
  const isNumberCompare = NUMBER_TYPES.has(field.type) && NUMERIC_OPERATORS.has(condition.operator);

  if (
    isNumberCompare &&
    typeof value === 'string' &&
    value.trim() !== '' &&
    Number.isNaN(Number(value))
  ) {
    return akMT('reportModule.view.enterNumber');
  }

  return null;
}
