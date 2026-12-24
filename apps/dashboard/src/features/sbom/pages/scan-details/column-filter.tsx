import { useState } from 'react';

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
import { AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** One choice of a column filter; an empty value is "All". */
export interface ColumnFilterOption {
  value: string;
  label: string;
}

/** Props for the `SbomColumnFilter` component. */
interface SbomColumnFilterProps {
  /** Names the filter for the tests. */
  name: string;
  title: string;
  options: ColumnFilterOption[];
  /** The chosen value; `null` is no filter. */
  selected: string | null;
  onSelect: (value: string | null) => void;
  /** Classes for the panel of choices, for a filter irene draws wider than the rest. */
  panelClassName?: string;
}

/**
 * A column header that filters its column: the icon and title open the choices,
 * and "clear filter" shows while one is applied.
 *
 * @param props.name - Names the filter for the tests.
 * @param props.title - The column's title, also heading the choices.
 * @param props.options - The choices, "All" first with an empty value.
 * @param props.selected - The chosen value.
 * @param props.onSelect - Called with the value chosen, `null` for none.
 * @param props.panelClassName - Classes for the panel.
 */
export function SbomColumnFilter({
  name,
  title,
  options,
  selected,
  onSelect,
  panelClassName,
}: Readonly<SbomColumnFilterProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const isApplied = selected !== null;

  return (
    <AkFilterDropdown
      open={isOpen}
      onOpenChange={setIsOpen}
      value={selected ?? ''}
      onValueChange={(value) => onSelect(value || null)}
      testId={name}
    >
      <AkPopoverTrigger
        className="flex cursor-pointer items-center gap-1"
        data-test-sbom-column-filter={name}
      >
        <AkIcon
          name="material-symbols:filter-list"
          className={cn('size-4.5', isApplied && 'text-primary')}
        />

        <AkTypography tag="span" variant="subtitle2" className="font-medium">
          {title}
        </AkTypography>
      </AkPopoverTrigger>

      <AkFilterDropdownContent className={cn('w-43.75 min-w-43.75', panelClassName)}>
        <AkFilterDropdownHeading variant="subtitle2" className="text-sm uppercase">
          {title}
        </AkFilterDropdownHeading>

        <AkFilterDropdownList label={title}>
          {options.map((option) => (
            <AkFilterDropdownItem key={option.value} value={option.value}>
              {option.label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>

        {isApplied && (
          <AkFilterDropdownFooter>
            <button
              type="button"
              className="cursor-pointer text-primary underline"
              onClick={() => {
                setIsOpen(false);
                onSelect(null);
              }}
              data-test-sbom-column-filter-clear={name}
            >
              {akMT('clearFilter')}
            </button>
          </AkFilterDropdownFooter>
        )}
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}
