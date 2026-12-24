import { toReportFilterChoice, type ApiReportFilterField } from '@irene/api/services/report';
import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';

import {
  LIST_OPERATORS,
  VALUELESS_OPERATORS,
  type FilterCondition,
} from '@/features/reports/utils/report-view/filter-conditions';

import { ChipsField } from './chips-field';
import { FilterSelect } from './filter-select';

const NUMBER_TYPES = new Set(['integer', 'float', 'number']);
const DATE_TYPES = new Set(['datetime', 'date']);

const BOOLEAN_CHOICES = [
  { value: 'true', label: 'True' },
  { value: 'false', label: 'False' },
];

/**
 * The fixed values a field can be filtered on: its own choices, true and false for a boolean, or
 * none when the value is typed.
 *
 * @param field - The filtered field.
 * @returns The choices, or null for a typed value.
 */
function _choicesOf(field: ApiReportFilterField) {
  if (field.choices?.length) {
    return field.choices.map(toReportFilterChoice);
  }

  return field.type === 'boolean' ? BOOLEAN_CHOICES : null;
}

interface FilterValueProps {
  field: ApiReportFilterField;
  condition: FilterCondition;
  error: string | null;
  label: string;
  onChange: (value: FilterCondition['value']) => void;
}

/* A range's two ends, each read when the field draws so it follows the active language. */
const RANGE_ENDS = [
  { key: 'from', label: () => akMT('reportModule.view.rangeFrom') },
  { key: 'to', label: () => akMT('reportModule.view.rangeTo') },
] as const;

/** A text box for one value, a date picker for a date column, with the number keypad for numbers. */
function ValueInput(
  props: Readonly<{
    field: ApiReportFilterField;
    value: string;
    label: string;
    placeholder: string;
    error?: boolean;
    onChange: (value: string) => void;
    onEnter?: () => void;
  }>
) {
  return (
    <AkInput
      aria-label={props.label}
      aria-invalid={props.error === true}
      type={DATE_TYPES.has(props.field.type) ? 'date' : 'text'}
      inputMode={NUMBER_TYPES.has(props.field.type) ? 'decimal' : undefined}
      value={props.value}
      placeholder={props.placeholder}
      wrapperClassName="min-w-0"
      fieldClassName="
        h-8.5 border-border bg-background shadow-none
        focus-within:border-neutral-500 focus-within:shadow-21 focus-within:ring-0
      "
      className="
        px-3 text-base text-foreground
        placeholder:text-base placeholder:text-foreground-disabled
      "
      onChange={(event) => props.onChange(event.target.value)}
      onKeyDown={(event) => {
        if (props.onEnter && event.key === 'Enter') {
          event.preventDefault();
          props.onEnter();
        }
      }}
      data-test-report-filter-value
    />
  );
}

/** The values picked or typed for any of / none of, as chips inside one box. */
function ValueList(
  props: Readonly<{
    field: ApiReportFilterField;
    choices: { value: string; label: string }[] | null;
    values: string[];
    label: string;
    error: boolean;
    onChange: (values: string[]) => void;
  }>
) {
  return (
    <ChipsField
      values={props.values}
      choices={props.choices}
      label={props.label}
      placeholder={
        props.choices
          ? akMT('reportModule.advancedFilters.selectValue', { label: props.field.label })
          : akMT('reportModule.view.addListValue')
      }
      error={props.error}
      onChange={props.onChange}
    />
  );
}

/**
 * The value half of a filter condition, as the design draws it: a pick list
 * for a column with fixed values, otherwise a field (a date for dates). Any of
 * and none of take several values (picked, or typed and added with Enter), a
 * range takes its two ends, and "exists" and "does not exist" need none.
 *
 * @param props.field - The column filtered.
 * @param props.condition - The condition being edited.
 * @param props.error - Why the value cannot be used, shown by a red border.
 * @param props.label - The field's accessible name.
 * @param props.onChange - Receives the new value.
 */
export function FilterValue({
  field,
  condition,
  error,
  label,
  onChange,
}: Readonly<FilterValueProps>) {
  const { operator, value } = condition;

  if (VALUELESS_OPERATORS.has(operator)) {
    return null;
  }

  const choices = _choicesOf(field);

  if (LIST_OPERATORS.has(operator)) {
    return (
      <ValueList
        field={field}
        choices={choices}
        values={Array.isArray(value) ? value.map(String) : []}
        label={label}
        error={error !== null}
        onChange={(values) => onChange(values)}
      />
    );
  }

  if (operator === 'range') {
    const [low, high] = Array.isArray(value) ? value : [];
    const ends = [low, high].map((end) => (end === null || end === undefined ? '' : String(end)));

    return (
      <div className="flex min-w-0 items-center gap-1.5">
        {RANGE_ENDS.map((end, index) => {
          const endLabel = end.label();

          return (
            <ValueInput
              key={end.key}
              field={field}
              value={ends[index]}
              label={`${label}: ${endLabel}`}
              placeholder={endLabel}
              error={error !== null}
              onChange={(next) => onChange(index === 0 ? [next, ends[1]] : [ends[0], next])}
            />
          );
        })}
      </div>
    );
  }

  const text = value === null || Array.isArray(value) ? '' : String(value);

  if (choices) {
    return (
      <FilterSelect
        aria-label={label}
        value={text}
        placeholder={akMT('reportModule.advancedFilters.selectValue', { label: field.label })}
        options={choices}
        onChange={(next) => onChange(next || null)}
      />
    );
  }

  return (
    <ValueInput
      field={field}
      value={text}
      label={label}
      placeholder={akMT('reportModule.advancedFilters.enterValue')}
      error={error !== null}
      onChange={onChange}
    />
  );
}
