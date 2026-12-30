import { useState } from 'react';

import {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownFooter,
  AkFilterDropdownHeading,
  AkFilterDropdownItem,
  AkFilterDropdownList,
} from '@irene/ui/ak-filter-dropdown';

import { ENUMS, ENUMS_DISPLAY } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

const { SBOM_COMPONENT_TYPE } = ENUMS;
const TYPE_NAMES = ENUMS_DISPLAY.SBOM_COMPONENT_TYPE_NAMES;

/** The choices, by the names the server filters on; an empty value is every type. */
const typeOptions = () => [
  { value: '', label: akMT('all') },
  { value: TYPE_NAMES[SBOM_COMPONENT_TYPE.FRAMEWORK], label: akMT('framework') },
  { value: TYPE_NAMES[SBOM_COMPONENT_TYPE.LIBRARY], label: akMT('library') },
  { value: TYPE_NAMES[SBOM_COMPONENT_TYPE.FILE], label: akMT('file') },
  {
    value: TYPE_NAMES[SBOM_COMPONENT_TYPE.MACHINE_LEARNING_MODEL],
    label: akMT('sbomModule.mlModel'),
  },
];

/** Props for the `SbomInventoryTypeFilter` component. */
interface SbomInventoryTypeFilterProps {
  /** The type's name, such as `library`; empty is every type. */
  type: string;
  onTypeChange: (type: string) => void;
}

/**
 * The button that narrows the inventory to one type of component, reading the
 * type chosen, and "Component Type" while none is.
 *
 * A type it does not know still counts as a filter: the icon is coloured and
 * "Clear filter" shows, but no choice is marked, as in irene.
 *
 * @param props.type - The name of the type chosen.
 * @param props.onTypeChange - Called with the name chosen, empty for every type.
 */
export function SbomInventoryTypeFilter({
  type,
  onTypeChange,
}: Readonly<SbomInventoryTypeFilterProps>) {
  const [isOpen, setIsOpen] = useState(false);

  const title = akMT('sbomModule.componentType');
  const options = typeOptions();
  const isApplied = type !== '';
  const chosen = isApplied ? options.find(({ value }) => value === type) : undefined;

  return (
    <AkFilterDropdown
      open={isOpen}
      onOpenChange={setIsOpen}
      value={type}
      onValueChange={onTypeChange}
      testId="sbom-inventory-type"
    >
      <AkPopoverTrigger asChild>
        <AkButton
          variant="outlined"
          color="neutral"
          leftIcon={
            <AkIcon
              name="material-symbols:filter-list"
              className={cn('size-5.25', isApplied && 'text-primary')}
            />
          }
          data-test-sbom-inventory-type-filter
        >
          <AkTypography tag="span">{chosen?.label ?? title}</AkTypography>
        </AkButton>
      </AkPopoverTrigger>

      <AkFilterDropdownContent align="end" className="w-43.75 min-w-43.75 border-0 shadow-7">
        <AkFilterDropdownHeading
          variant="subtitle2"
          className="h-auto border-b-0 bg-neutral-100 px-3.5 py-1.75 text-sm uppercase"
        >
          {title}
        </AkFilterDropdownHeading>

        <AkFilterDropdownList label={title}>
          {options.map(({ value, label }) => (
            <AkFilterDropdownItem
              key={value}
              value={value}
              className={cn('pr-0 pl-3.5 hover:bg-neutral-200', value === type && 'bg-transparent')}
            >
              {label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>

        {isApplied && (
          <AkFilterDropdownFooter className="border-t-0 bg-neutral-200 py-1.75 pr-0 pl-3.5">
            <button
              type="button"
              className="cursor-pointer text-primary underline"
              onClick={() => {
                setIsOpen(false);
                onTypeChange('');
              }}
              data-test-sbom-inventory-type-filter-clear
            >
              {akMT('clearFilter')}
            </button>
          </AkFilterDropdownFooter>
        )}
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}
