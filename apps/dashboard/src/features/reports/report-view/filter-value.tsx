import { toReportFilterChoice, type ApiReportFilterField } from '@irene/api/services/report-request';
import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

import { FilterSelect } from './filter-select';
import type { FilterCondition } from './state';

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);
const DATE_TYPES = new Set(['datetime', 'date']);

const BOOLEAN_CHOICES = [
  { value: 'true', label: 'True' },
  { value: 'false', label: 'False' },
];

interface FilterValueProps {
  field: ApiReportFilterField;
  condition: FilterCondition;
  error: string | null;
  label: string;
  onChange: (value: FilterCondition['value']) => void;
}

/**
 * The value half of a filter condition, as the design draws it: a pick list
 * for a column with fixed values, otherwise a field (a date for dates).
 * "Is empty" needs no value.
 *
 * @param props.field - The column filtered.
 * @param props.condition - The condition being edited.
 * @param props.error - Why the value cannot be used, shown by a red border.
 * @param props.label - The field's accessible name.
 * @param props.onChange - Receives the new value.
 */
export function FilterValue({ field, condition, error, label, onChange }: Readonly<FilterValueProps>) {
  if (condition.operator === 'isnull') {
    return null;
  }

  const choices = field.choices?.length
    ? field.choices.map(toReportFilterChoice)
    : field.type === 'boolean'
      ? BOOLEAN_CHOICES
      : null;

  const text = condition.value === null || Array.isArray(condition.value) ? '' : String(condition.value);

  if (choices) {
    return (
      <FilterSelect
        aria-label={label}
        value={text}
        options={[
          { value: '', label: akMT('reportModule.advancedFilters.selectValue', { label: field.label }) },
          ...choices,
        ]}
        onChange={(value) => onChange(value || null)}
      />
    );
  }

  return (
    <input
      aria-label={label}
      aria-invalid={error !== null}
      type={DATE_TYPES.has(field.type) ? 'date' : 'text'}
      inputMode={NUMBER_TYPES.has(field.type) ? 'decimal' : undefined}
      value={text}
      placeholder={akMT('reportModule.advancedFilters.enterValue')}
      className={cn(
        `
          h-8.5 w-full min-w-0 rounded-sm border bg-background px-3 text-base text-foreground
          outline-none
          placeholder:text-foreground-disabled
          focus:border-neutral-500 focus:shadow-[0_0_0_3px_rgba(0,0,0,0.05)]
        `,
        error ? 'border-danger' : 'border-border'
      )}
      onChange={(event) => onChange(event.target.value)}
      data-test-report-filter-value
    />
  );
}
