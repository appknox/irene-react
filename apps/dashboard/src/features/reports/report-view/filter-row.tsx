import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import type { ApiReportFilterField } from '@irene/api/services/report';

import { getFilterValueError } from './filter-rules';
import { FilterSelect } from './filter-select';
import { FilterValue } from './filter-value';
import { getFilterOperators, type FilterCondition, type FilterOperator } from './state';

/** Each operator's label, in the design's words. */
const OPERATOR_LABELS: Record<FilterOperator, () => string> = {
  eq: () => akMT('reportModule.advancedFilters.equalTo'),
  neq: () => akMT('reportModule.advancedFilters.notEqualTo'),
  gt: () => akMT('reportModule.advancedFilters.greaterThan'),
  gte: () => akMT('reportModule.advancedFilters.greaterThanOrEqual'),
  lt: () => akMT('reportModule.advancedFilters.lessThan'),
  lte: () => akMT('reportModule.advancedFilters.lessThanOrEqual'),
  in: () => akMT('reportModule.advancedFilters.anyOf'),
  not_in: () => akMT('reportModule.advancedFilters.noneOf'),
  contains: () => akMT('reportModule.advancedFilters.contains'),
  icontains: () => akMT('reportModule.advancedFilters.contains'),
  startswith: () => akMT('reportModule.advancedFilters.startsWith'),
  endswith: () => akMT('reportModule.advancedFilters.endsWith'),
  isnull: () => akMT('reportModule.advancedFilters.doesNotExist'),
};

/** The dotted line that joins the parts of a condition. */
function Connector() {
  return (
    <span
      aria-hidden="true"
      className="h-0 w-3.5 shrink-0 border-t border-dotted border-border-strong"
    />
  );
}

interface FilterRowProps {
  index: number;
  field: ApiReportFilterField;
  condition: FilterCondition;
  columnOptions: ApiReportFilterField[];
  onChange: (condition: FilterCondition) => void;
  onFieldChange: (field: string) => void;
  onRemove: () => void;
}

/**
 * One condition, as the design draws it: how it joins the one before (Where
 * for the first), the column, the comparison, the value and a remove button,
 * joined by dotted lines. Only AND is offered for now; OR waits on Luna.
 *
 * @param props.index - Its place in the list.
 * @param props.field - The column it filters.
 * @param props.condition - The condition.
 * @param props.columnOptions - The columns it can move to: its own and the unused ones.
 * @param props.onChange - Receives the edited condition.
 * @param props.onFieldChange - Moves it to another column.
 * @param props.onRemove - Removes it.
 */
export function FilterRow(props: Readonly<FilterRowProps>) {
  const { index, field, condition } = props;
  const position = index + 1;
  const error = getFilterValueError(field, condition);
  const operators = getFilterOperators(field);

  /* A saved condition may use an operator the list no longer offers; it stays selectable. */
  const operatorOptions = operators.includes(condition.operator)
    ? operators
    : [condition.operator, ...operators];

  return (
    <li className="rounded-xs bg-background-subtle p-3.5" data-test-report-filter-row>
      <div className="flex items-center">
        <div className="w-20 shrink-0">
          {index === 0 ? (
            <span
              className="
                inline-flex h-8.5 w-full items-center justify-center rounded-sm bg-neutral-200
                text-base font-semibold text-foreground
              "
            >
              {akMT('reportModule.advancedFilters.where')}
            </span>
          ) : (
            <FilterSelect
              aria-label={akMT('reportModule.view.conditionJoin', { position })}
              value="and"
              options={[
                { value: 'and', label: akMT('reportModule.view.joinAnd') },
                { value: 'or', label: akMT('reportModule.view.joinOrUnavailable'), disabled: true },
              ]}
              onChange={() => undefined}
            />
          )}
        </div>

        <Connector />

        <FilterSelect
          className="flex-[1.3]"
          aria-label={akMT('reportModule.view.conditionColumn', { position })}
          value={condition.field}
          options={props.columnOptions.map((option) => ({
            value: option.field,
            label: option.label,
          }))}
          onChange={props.onFieldChange}
        />

        <Connector />

        <FilterSelect
          className="flex-1"
          aria-label={akMT('reportModule.view.conditionOperator', { position })}
          value={condition.operator}
          options={operatorOptions.map((operator) => ({
            value: operator,
            label: OPERATOR_LABELS[operator](),
          }))}
          onChange={(operator) =>
            props.onChange({ ...condition, operator: operator as FilterOperator, value: null })
          }
        />

        <Connector />

        <div className="min-w-0 flex-[1.3]">
          <FilterValue
            field={field}
            condition={condition}
            error={error}
            label={akMT('reportModule.view.conditionValue', { position })}
            onChange={(value) => props.onChange({ ...condition, value })}
          />
        </div>

        <button
          type="button"
          aria-label={akMT('reportModule.view.removeConditionAt', { position })}
          title={akMT('reportModule.view.removeConditionTitle')}
          className="
            ml-2.5 flex size-9 shrink-0 items-center justify-center rounded-sm text-foreground
            hover:bg-neutral-200
            focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
          "
          onClick={props.onRemove}
        >
          <AkIcon name="material-symbols:delete-outline" className="size-4.25" />
        </button>
      </div>

      {error && (
        <p role="alert" className="m-0 mt-1.5 text-right text-base leading-4.75 text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
