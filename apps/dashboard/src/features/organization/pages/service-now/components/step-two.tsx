import { Fragment } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiServiceNowTable } from '@irene/api/services/integration';

import {
  isCustomTable,
  serviceNowTableChoices,
  type ColumnChoice,
  type FieldMapping as Mapping,
} from '../mapping';

import { ServiceNowFieldMapping } from './field-mapping';
import { ServiceNowTableSearch } from './table-search';

interface StepTwoProps {
  table: string;
  onTableChange: (table: string) => void;
  customTable: {
    query: string;
    suggestions: ApiServiceNowTable[];
    isSearching: boolean;
    error: string | null;
    selected: ApiServiceNowTable | null;
    onQueryChange: (query: string) => void;
    onSelect: (table: ApiServiceNowTable) => void;
    onClear: () => void;
  };
  columns: { items: ColumnChoice[]; isLoading: boolean };
  mapping: { value: Mapping; onChange: (sourceKey: string, column: string | undefined) => void };
}

/**
 * The second step: which table items are raised in, and what goes in its columns.
 *
 * The two standard tables need nothing further. A custom one is searched for on
 * the instance, and once chosen its columns are read so each can be mapped onto
 * an Appknox field.
 *
 * @param props.table - The chosen table, as the select holds it.
 * @param props.onTableChange - Called with the newly chosen table.
 * @param props.customTable - The search for an instance's own table, and what it has found.
 * @param props.columns - The chosen table's columns, and whether they are still being read.
 * @param props.mapping - What is mapped where, and how to change it.
 */
export function ServiceNowStepTwo({
  table,
  onTableChange,
  customTable,
  columns,
  mapping,
}: Readonly<StepTwoProps>) {
  const isCustom = isCustomTable(table);

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2.75 px-7 py-5.25">
        <div className="flex flex-col gap-1">
          <AkTypography tag="h2" variant="h6">
            {akMT('serviceNow.serviceNowTable')}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('serviceNow.selectServiceNowTable')}
          </AkTypography>
        </div>

        <div className="grid grid-cols-[minmax(12.5rem,1fr)_1.5fr] items-center gap-3.5">
          <AkSelect value={table} onValueChange={onTableChange}>
            {/* Matches the field beside it. Plain h-9 loses to the trigger's own size variant. */}
            <AkSelectTrigger
              className="w-full bg-background data-[size=default]:h-9"
              data-test-service-now-table
            >
              <AkSelectValue placeholder={akMT('serviceNow.selectServiceNowTable')} />
            </AkSelectTrigger>

            <AkSelectContent>
              {serviceNowTableChoices().map((choice) => (
                <AkSelectItem key={choice.value} value={choice.value}>
                  {choice.label}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>

          {isCustom && <ServiceNowTableSearch {...customTable} />}
        </div>
      </div>

      {isCustom && columns.isLoading && (
        <Fragment>
          <AkDivider color="dark" />

          <div className="flex justify-center p-7">
            <AkSpinner className="size-6" />
          </div>
        </Fragment>
      )}

      {isCustom && !columns.isLoading && customTable.selected && (
        <Fragment>
          <AkDivider color="dark" />

          <div className="px-7 py-5.25">
            <ServiceNowFieldMapping
              columns={columns.items}
              mapping={mapping.value}
              onChange={mapping.onChange}
            />
          </div>
        </Fragment>
      )}
    </div>
  );
}
