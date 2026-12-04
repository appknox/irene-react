import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { cn } from '@irene/ui/cn';
import type { ApiReportFilterField } from '@irene/api/services/report';

import {
  getFilterOperators,
  isConditionComplete,
  normaliseCondition,
  type FilterCondition,
} from './state';

import { ToolbarChip } from './body-toolbar';
import { FilterRow } from './filter-row';
import { getFilterValueError } from './filter-rules';
import { PopoverHeader, PopoverLinkButton } from './popover-parts';
import { POPOVER_CLASS } from './popover-styles';

/** The most conditions one report takes, as the design caps them. */
const MAX_FILTER_CONDITIONS = 8;

interface FiltersPopoverProps {
  fields: ApiReportFilterField[];
  filters: FilterCondition[];
  rowCount: number;
  onApply: (filters: FilterCondition[]) => void;
}

/** A blank condition on a column, with that column's first operator. */
const _newCondition = (field: ApiReportFilterField): FilterCondition => ({
  field: field.field,
  operator: getFilterOperators(field)[0] ?? 'eq',
  value: null,
});

/** The conditions a draft would apply: those with a value, made ready for Luna. */
const _applicable = (draft: FilterCondition[], byField: Map<string, ApiReportFilterField>) =>
  draft.flatMap((condition) => {
    const field = byField.get(condition.field);

    return field && isConditionComplete(condition) ? [normaliseCondition(condition, field)] : [];
  });

/**
 * Advanced filters: conditions on a row, each on its own column, joined with
 * AND, OR or AND NOT, as the design lays them out. Edits stay a draft until Apply filters; closing
 * any other way drops them. A condition without a value is left out.
 * Filters narrow the table and downloads, never the chart.
 *
 * @param props.fields - The columns that can be filtered.
 * @param props.filters - The conditions applied now.
 * @param props.rowCount - How many rows the table shows now.
 * @param props.onApply - Receives the conditions to apply.
 */
export function FiltersPopover({
  fields,
  filters,
  rowCount,
  onApply,
}: Readonly<FiltersPopoverProps>) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterCondition[]>(filters);
  const byField = new Map(fields.map((field) => [field.field, field]));

  const unused = fields.filter(
    (field) => !draft.some((condition) => condition.field === field.field)
  );

  const blank = () => (fields[0] ? [_newCondition(fields[0])] : []);

  const applicable = _applicable(draft, byField);

  const hasError = draft.some((condition) => {
    const field = byField.get(condition.field);

    return field ? getFilterValueError(field, condition) !== null : false;
  });

  const isChanged = JSON.stringify(applicable) !== JSON.stringify(filters);
  const isAtLimit = draft.length >= MAX_FILTER_CONDITIONS;

  const openChange = (isOpen: boolean) => {
    setDraft(isOpen && filters.length === 0 ? blank() : filters);
    setOpen(isOpen);
  };

  const update = (index: number, next: FilterCondition) =>
    setDraft(draft.map((condition, at) => (at === index ? next : condition)));

  const remove = (index: number) =>
    setDraft(draft.length === 1 ? blank() : draft.filter((_, at) => at !== index));

  const apply = () => {
    onApply(applicable);
    setOpen(false);
  };

  return (
    <AkPopover open={open} onOpenChange={openChange}>
      <AkPopoverTrigger asChild>
        <ToolbarChip
          icon="lucide:plus"
          label={akMT('reportModule.advancedFilter')}
          count={filters.length}
          disabled={fields.length === 0}
          data-test-report-filters-trigger
        />
      </AkPopoverTrigger>

      <AkPopoverContent
        align="start"
        sideOffset={6}
        aria-label={akMT('reportModule.view.advancedFiltersTitle')}
        className={cn(POPOVER_CLASS, 'w-185')}
        data-test-report-filters
      >
        <PopoverHeader title={akMT('reportModule.view.advancedFiltersTitle')}>
          <PopoverLinkButton
            disabled={applicable.length === 0 && draft.length <= 1}
            onClick={() => setDraft(blank())}
          >
            {akMT('reportModule.view.clearAll')}
          </PopoverLinkButton>
        </PopoverHeader>

        <div className="max-h-[min(60vh,520px)] overflow-y-auto px-3.5 py-3">
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {draft.map((condition, index) => {
              const field = byField.get(condition.field);

              return field ? (
                <FilterRow
                  key={`${condition.field}-${index}`}
                  index={index}
                  conditions={draft}
                  field={field}
                  condition={condition}
                  columnOptions={[field, ...unused]}
                  onChange={(next) => update(index, next)}
                  onFieldChange={(name) => {
                    const next = byField.get(name);

                    if (next) {
                      update(index, { ..._newCondition(next), join: condition.join });
                    }
                  }}
                  onRemove={() => remove(index)}
                />
              ) : null;
            })}
          </ul>

          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              disabled={isAtLimit || unused.length === 0}
              className="
                inline-flex h-9 items-center gap-2 rounded-sm border border-primary/20 bg-primary/20
                px-3 text-base text-primary
                hover:bg-primary/18
                focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                disabled:cursor-not-allowed disabled:opacity-50
              "
              onClick={() => unused[0] && setDraft([...draft, _newCondition(unused[0])])}
              data-test-report-filters-add
            >
              <AkIcon name="material-symbols:add" className="size-4" />
              {akMT('reportModule.advancedFilters.addNewCondition')}
            </button>

            {isAtLimit && (
              <span className="text-base text-foreground-muted">
                {akMT('reportModule.view.upToConditions', { max: MAX_FILTER_CONDITIONS })}
              </span>
            )}
          </div>
        </div>

        <p
          role="status"
          className="
            m-0 border-t border-divider-strong px-3.5 py-2.25 text-md leading-4.5
            text-foreground-muted
          "
        >
          {filters.length === 0 && applicable.length === 0 && (
            <strong className="font-semibold text-foreground">
              {akMT('reportModule.view.allRows', { count: rowCount })}{' '}
            </strong>
          )}

          {akMT('reportModule.view.filtersNote')}
        </p>

        <div
          className="
            flex items-center justify-end gap-2 border-t border-divider-strong px-3.5 py-2.5
          "
        >
          <AkButton variant="text" color="neutral" onClick={() => openChange(false)}>
            {akMT('cancel')}
          </AkButton>

          <AkButton
            disabled={!isChanged || hasError}
            className="disabled:bg-primary disabled:text-white disabled:opacity-50"
            onClick={apply}
            data-test-report-filters-apply
          >
            {akMT('reportModule.view.applyFilters')}
          </AkButton>
        </div>
      </AkPopoverContent>
    </AkPopover>
  );
}
