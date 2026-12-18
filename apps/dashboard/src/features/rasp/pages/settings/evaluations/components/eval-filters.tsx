import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEvalRunsFilter } from '@irene/api/services/rasp';

import { RaspPanelBody } from '@/features/rasp/components/rasp-panel';

import {
  EVAL_ANY,
  EVAL_ENVIRONMENTS,
  EVAL_SOURCE_KINDS,
  evalRunsFilter,
  NO_EVAL_FILTERS,
  type EvalFilterForm,
} from '../utils';

/** Props for a select of the filter row. */
interface FilterSelectProps {
  id: string;
  label: string;
  anyLabel: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}

/**
 * One select of the filter row, its first option matching every run.
 *
 * @param props - The select's id, label, value, options and change handler.
 */
function FilterSelect({
  id,
  label,
  anyLabel,
  value,
  options,
  onChange,
}: Readonly<FilterSelectProps>) {
  return (
    <div className="flex w-40 flex-col gap-1">
      <AkLabel id={`${id}-label`} size="small">
        {label}
      </AkLabel>

      <AkSelect value={value} onValueChange={onChange}>
        <AkSelectTrigger aria-labelledby={`${id}-label`} className="h-9 w-full">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          <AkSelectItem value={EVAL_ANY}>{anyLabel}</AkSelectItem>

          {options.map((option) => (
            <AkSelectItem key={option} value={option}>
              {option}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}

/**
 * The runs' filters, applied on Filter and dropped on Clear: the record's own
 * dimensions, source kind, scenario, environment and the run's day.
 *
 * @param props.onSearch - Called with the filters to read the runs with.
 */
export function RaspEvalFilters({
  onSearch,
}: Readonly<{ onSearch: (filters: ApiRaspEvalRunsFilter) => void }>) {
  const [form, setForm] = useState<EvalFilterForm>(NO_EVAL_FILTERS);

  const set = (field: keyof EvalFilterForm) => (value: string) =>
    setForm({ ...form, [field]: value });

  return (
    <RaspPanelBody>
      <div className="flex flex-wrap items-end gap-4" data-test-rasp-eval-filters>
        <FilterSelect
          id="rasp-eval-source"
          label={akMT('rasp.settings.evals.filters.sourceKind')}
          anyLabel={akMT('rasp.settings.evals.filters.allKinds')}
          value={form.sourceKind}
          options={EVAL_SOURCE_KINDS}
          onChange={set('sourceKind')}
        />

        <div className="flex w-40 flex-col gap-1">
          <AkLabel htmlFor="rasp-eval-scenario" size="small">
            {akMT('rasp.settings.evals.filters.scenario')}
          </AkLabel>

          <AkInput
            id="rasp-eval-scenario"
            value={form.scenarioId}
            maxLength={64}
            placeholder={akMT('rasp.settings.evals.filters.scenarioPlaceholder')}
            onChange={(event) => set('scenarioId')(event.target.value)}
          />
        </div>

        <FilterSelect
          id="rasp-eval-environment"
          label={akMT('rasp.settings.evals.filters.environment')}
          anyLabel={akMT('rasp.settings.evals.filters.allEnvironments')}
          value={form.environmentCode}
          options={EVAL_ENVIRONMENTS}
          onChange={set('environmentCode')}
        />

        {(['from', 'to'] as const).map((bound) => (
          <div key={bound} className="flex w-40 flex-col gap-1">
            <AkLabel htmlFor={`rasp-eval-${bound}`} size="small">
              {akMT(`rasp.settings.evals.filters.${bound}`)}
            </AkLabel>

            <AkInput
              id={`rasp-eval-${bound}`}
              type="date"
              value={form[bound]}
              onChange={(event) => set(bound)(event.target.value)}
            />
          </div>
        ))}

        <AkButton
          variant="outlined"
          color="neutral"
          onClick={() => onSearch(evalRunsFilter(form))}
          data-test-rasp-eval-filter
        >
          {akMT('rasp.settings.evals.filters.apply')}
        </AkButton>

        <AkButton
          variant="text"
          color="neutral"
          onClick={() => {
            setForm(NO_EVAL_FILTERS);
            onSearch({});
          }}
          data-test-rasp-eval-clear
        >
          {akMT('rasp.settings.evals.filters.clear')}
        </AkButton>
      </div>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.settings.evals.importerNote')}
      </AkTypography>
    </RaspPanelBody>
  );
}
