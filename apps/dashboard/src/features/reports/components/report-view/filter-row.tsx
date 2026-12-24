import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import type { ApiReportFilterField } from '@irene/api/services/report';

import {
  canExpressJoins,
  getFilterOperators,
  type FilterCondition,
  type FilterJoin,
  type FilterOperator,
} from '@/features/reports/utils/report-view/state';

import { getFilterValueError } from '@/features/reports/utils/report-view/filter-rules';

import { FilterSelect } from './filter-select';
import { FilterValue } from './filter-value';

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
  icontains: () => akMT('reportModule.advancedFilters.containsCaseInsensitive'),
  startswith: () => akMT('reportModule.advancedFilters.startsWith'),
  endswith: () => akMT('reportModule.advancedFilters.endsWith'),
  range: () => akMT('reportModule.advancedFilters.range'),
  exists: () => akMT('reportModule.advancedFilters.exists'),
  isnull: () => akMT('reportModule.advancedFilters.doesNotExist'),
};

/** The ways a condition joins the one before it. */
const JOINS: { join: FilterJoin; label: () => string }[] = [
  { join: 'and', label: () => akMT('reportModule.view.joinAnd') },
  { join: 'or', label: () => akMT('reportModule.view.joinOr') },
  { join: 'not', label: () => akMT('reportModule.view.joinAndNot') },
];

const LIST_KINDS: FilterOperator[] = ['in', 'not_in'];
const NO_PLAIN_VALUE: FilterOperator[] = ['in', 'not_in', 'range', 'exists', 'isnull'];

/**
 * What a value becomes when the comparison changes: a list stays a list, a
 * single value a single value, and moving between the two keeps one value (the
 * first of a list, or the single value as a list of one) rather than losing it.
 */
function carryValue(from: FilterOperator, to: FilterOperator, value: FilterCondition['value']) {
  const fromList = LIST_KINDS.includes(from);
  const toList = LIST_KINDS.includes(to);
  const fromPlain = !NO_PLAIN_VALUE.includes(from);
  const toPlain = !NO_PLAIN_VALUE.includes(to);

  if (from === to || (fromList && toList) || (fromPlain && toPlain)) {
    return value;
  }

  if (fromList && toPlain) {
    return Array.isArray(value) && value.length > 0 ? value[0] : null;
  }

  if (fromPlain && toList) {
    return value === null || value === '' || Array.isArray(value) ? null : [String(value)];
  }

  return null;
}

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
  /** Every condition in the draft, to tell which joins the report's filter format can say. */
  conditions: FilterCondition[];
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
 * joined by dotted lines. A condition joins the one before with AND, OR or
 * AND NOT; a join Luna's format cannot say is offered greyed out.
 *
 * @param props.index - Its place in the list.
 * @param props.conditions - Every condition in the draft.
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
              value={condition.join ?? 'and'}
              options={JOINS.map(({ join, label }) => ({
                value: join,
                label: label(),
                disabled:
                  join !== (condition.join ?? 'and') &&
                  !canExpressJoins(
                    props.conditions.map((other, at) => (at === index ? { ...other, join } : other))
                  ),
              }))}
              onChange={(join) => props.onChange({ ...condition, join: join as FilterJoin })}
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
            props.onChange({
              ...condition,
              operator: operator as FilterOperator,
              value: carryValue(condition.operator, operator as FilterOperator, condition.value),
            })
          }
        />

        <Connector />

        <div className="min-w-0 flex-[2]">
          <FilterValue
            field={field}
            condition={condition}
            error={error}
            label={akMT('reportModule.view.conditionValue', { position })}
            onChange={(value) => props.onChange({ ...condition, value })}
          />
        </div>

        <AkIconButton
          aria-label={akMT('reportModule.view.removeConditionAt', { position })}
          title={akMT('reportModule.view.removeConditionTitle')}
          className="
            ml-2.5 size-9 rounded-sm p-0
            hover:bg-neutral-200
            focus-visible:ring-2 focus-visible:ring-primary
            [&_svg]:size-4.25
          "
          onClick={props.onRemove}
        >
          <AkIcon name="material-symbols:delete-outline" />
        </AkIconButton>
      </div>

      {error && (
        <p role="alert" className="m-0 mt-1.5 text-right text-base leading-4.75 text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
