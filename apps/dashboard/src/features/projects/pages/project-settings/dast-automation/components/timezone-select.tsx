import { useMemo, useState } from 'react';

import {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownItem,
  AkFilterDropdownList,
  AkFilterDropdownSearch,
} from '@irene/ui/ak-filter-dropdown';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  searchTimezones,
  timezoneOptions,
} from '@/features/projects/pages/project-settings/dast-automation/utils/timezones';

interface TimezoneSelectProps {
  value: string;
  disabled?: boolean;
  onChange: (timezone: string) => void;
}

/**
 * The timezone the scan window is read in.
 *
 * The list runs to several hundred entries, so it is a dropdown with a search
 * above it rather than a select: a select keeps focus on its options, which
 * takes it off anything typed into one.
 *
 * @param props.value - The chosen timezone, as an IANA name.
 * @param props.disabled - Whether the choice is held while a save is in flight.
 * @param props.onChange - Called with the timezone chosen.
 */
export function TimezoneSelect({ value, disabled, onChange }: Readonly<TimezoneSelectProps>) {
  const [term, setTerm] = useState('');
  const options = useMemo(() => searchTimezones(term), [term]);
  const selectedTimezone = timezoneOptions().find((option) => option.value === value);

  return (
    <div className="flex flex-col gap-1.75">
      <AkTypography fontWeight="medium">{akMT('dastAutomation.scanWindowTimezone')}</AkTypography>

      <AkFilterDropdown
        value={value}
        onValueChange={onChange}
        onOpenChange={(open) => !open && setTerm('')}
        testId="timezone"
      >
        <AkPopoverTrigger
          disabled={disabled}
          className="
            flex h-8.75 w-80 items-center justify-between gap-2 rounded-sm border
            border-border-strong px-3 text-base
            disabled:cursor-not-allowed disabled:border-neutral-100 disabled:bg-neutral-100
            disabled:text-foreground-muted
          "
          data-test-dast-automation-timezone-select
        >
          <AkTypography tag="span" className="truncate">
            {selectedTimezone?.truncatedLabel ?? akMT('dastAutomation.scanWindowTimezone')}
          </AkTypography>

          <AkIcon name="material-symbols:arrow-drop-down" className="size-6 shrink-0" />
        </AkPopoverTrigger>

        <AkFilterDropdownContent className="w-80">
          <AkFilterDropdownSearch
            placeholder={akMT('search')}
            value={term}
            onSearch={setTerm}
            data-test-dast-automation-timezone-search
          />

          <AkFilterDropdownList
            label={akMT('dastAutomation.scanWindowTimezone')}
            emptyMessage={akMT('noResultsFound')}
          >
            {options.map((option) => (
              <AkFilterDropdownItem key={option.value} value={option.value}>
                {option.label}
              </AkFilterDropdownItem>
            ))}
          </AkFilterDropdownList>
        </AkFilterDropdownContent>
      </AkFilterDropdown>
    </div>
  );
}
