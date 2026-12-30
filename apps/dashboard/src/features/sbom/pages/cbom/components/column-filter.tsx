import {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownFooter,
  AkFilterDropdownHeading,
  AkFilterDropdownItem,
  AkFilterDropdownList,
} from '@irene/ui/ak-filter-dropdown';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopoverClose, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { cn } from '@irene/ui/cn';

/* A radio cannot stand for no value, so choosing no filter is an option of its own. */
const ALL = 'all';

interface ColumnFilterProps<TValue extends string> {
  column: string;
  options: readonly TValue[];
  optionLabel: (option: TValue) => string;
  value: TValue | undefined;
  onChange: (value: TValue | undefined) => void;
}

/**
 * The filter of one column, opened from the icon before its name as on the SBOM and AI BoM tabs.
 *
 * @param props.column - What the column is called.
 * @param props.options - The values to choose from.
 * @param props.optionLabel - What a value is called.
 * @param props.value - The value chosen, or undefined for all of them.
 * @param props.onChange - Called with the value chosen, or undefined for all of them.
 */
export function ColumnFilter<TValue extends string>({
  column,
  options,
  optionLabel,
  value,
  onChange,
}: Readonly<ColumnFilterProps<TValue>>) {
  const isSet = value !== undefined;

  return (
    <AkFilterDropdown
      value={value ?? ALL}
      onValueChange={(chosen) => onChange(options.find((option) => option === chosen))}
    >
      <AkPopoverTrigger
        aria-label={
          isSet
            ? akMT('sbomModule.cbom.filter.applied', { column, value: optionLabel(value) })
            : akMT('sbomModule.cbom.filter.open', { column })
        }
        className={cn(
          'inline-flex cursor-pointer items-center rounded-xs hover:text-primary',
          'data-[state=open]:text-primary',
          isSet && 'text-primary'
        )}
        data-test-cbom-filter
      >
        <AkIcon name="material-symbols:filter-list" className="size-5.25" />
      </AkPopoverTrigger>

      <AkFilterDropdownContent aria-label={column} className="min-w-44 overflow-hidden">
        <AkFilterDropdownHeading
          tag="h2"
          variant="subtitle2"
          className="h-auto bg-neutral-100 px-3.5 py-1.75 text-sm uppercase"
        >
          {column}
        </AkFilterDropdownHeading>

        <AkFilterDropdownList label={column}>
          <AkFilterDropdownItem value={ALL}>
            {akMT('sbomModule.cbom.filter.all')}
          </AkFilterDropdownItem>

          {options.map((option) => (
            <AkFilterDropdownItem key={option} value={option}>
              {optionLabel(option)}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>

        {isSet && (
          <AkFilterDropdownFooter className="bg-neutral-200 px-2.5 py-1.75">
            <AkPopoverClose
              onClick={() => onChange(undefined)}
              className="cursor-pointer text-base text-primary underline"
              data-test-cbom-clear-filter
            >
              {akMT('sbomModule.cbom.filter.clear')}
            </AkPopoverClose>
          </AkFilterDropdownFooter>
        )}
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}
