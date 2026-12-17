import { useEffect, useRef, useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';

import { ALL_FILTER } from '@/features/store-release-readiness/schemas/list-search';

/* How long typing holds still before the list is searched. */
const SEARCH_DEBOUNCE_MS = 500;

type FilterOption = { label: string; value: number };

type FilterSelectProps = {
  title: string;
  options: FilterOption[];
  value: number;
  onChange: (value: number) => void;
} & Record<`data-test-${string}`, boolean>;

/**
 * A filter on the list, its trigger reading the filter's name and the option
 * chosen, and each option marked with a radio.
 *
 * @param props.title - The filter's name.
 * @param props.options - What it can be set to.
 * @param props.value - What it is set to; an unknown value reads as the first option.
 * @param props.onChange - Called with the value chosen.
 */
export function FilterSelect({
  title,
  options,
  value,
  onChange,
  ...props
}: Readonly<FilterSelectProps>) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <AkSelect value={String(selected.value)} onValueChange={(chosen) => onChange(Number(chosen))}>
      <AkSelectTrigger
        className="
          h-8 w-auto rounded-xs border-border px-2
          hover:border-border-strong
          [&>svg]:hidden
        "
        {...props}
      >
        <AkSelectValue>
          <span className="flex items-center gap-1">
            <span className="flex items-center gap-1.75">
              <AkIcon name="material-symbols:filter-list" className="size-4.5 text-primary" />

              <AkTypography tag="span" className="text-sm">
                {title} -
              </AkTypography>
            </span>

            <AkTypography tag="span" fontWeight="medium" className="text-sm">
              {selected.label}
            </AkTypography>
          </span>
        </AkSelectValue>
      </AkSelectTrigger>

      <AkSelectContent className="w-auto min-w-max p-0">
        {options.map((option) => (
          <AkSelectItem
            key={option.value}
            value={String(option.value)}
            className="
              rounded-none bg-background px-2.75 py-1.75
              focus:bg-hover-light
              *:data-[slot=select-item-indicator]:hidden
            "
          >
            <span className="flex items-center gap-1.75">
              {/* The option itself carries the selection; the radio only shows it. */}
              <AkRadioGroup value={String(selected.value)} aria-hidden className="contents">
                <AkRadio
                  value={String(option.value)}
                  tabIndex={-1}
                  className="pointer-events-none"
                />
              </AkRadioGroup>

              {option.label}
            </span>
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}

type ListHeaderProps = {
  query: string;
  platform: number;
  verdict: number;
  onSearch: (query: string) => void;
  onPlatformChange: (platform: number) => void;
  onVerdictChange: (verdict: number) => void;
  onClearFilters: () => void;
};

/**
 * The list's title, its search by package name and its platform and
 * rejection-risk filters.
 *
 * The search waits for typing to stop before it is reported; clearing it is
 * reported at once. "Clear filter" shows while either filter is set and clears
 * both, leaving the search alone.
 *
 * @param props.query - The search the list is showing.
 * @param props.platform - The platform it is narrowed to, `-1` for every one.
 * @param props.verdict - The rejection risk it is narrowed to, `-1` for every one.
 * @param props.onSearch - Called with the search once typing stops, or with nothing when cleared.
 * @param props.onPlatformChange - Called with the platform chosen.
 * @param props.onVerdictChange - Called with the rejection risk chosen.
 * @param props.onClearFilters - Called to clear both filters.
 */
export function ListHeader({
  query,
  platform,
  verdict,
  onSearch,
  onPlatformChange,
  onVerdictChange,
  onClearFilters,
}: Readonly<ListHeaderProps>) {
  const [searchText, setSearchText] = useState(query);
  const [shownQuery, setShownQuery] = useState(query);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* The field follows a search the URL changes by itself, such as on going back. */
  if (shownQuery !== query) {
    setShownQuery(query);
    setSearchText(query);
  }

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const search = (text: string) => {
    setSearchText(text);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => onSearch(text), SEARCH_DEBOUNCE_MS);
  };

  const clearSearch = () => {
    clearTimeout(searchTimer.current);
    setSearchText('');
    onSearch('');
  };

  const platformOptions: FilterOption[] = [
    { label: akMT('all'), value: ALL_FILTER },
    { label: akMT('android'), value: ENUMS.PLATFORM.ANDROID },
    { label: akMT('ios'), value: ENUMS.PLATFORM.IOS },
  ];

  const verdictOptions: FilterOption[] = [
    { label: akMT('all'), value: ALL_FILTER },
    { label: akMT('high'), value: ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK },
    { label: akMT('medium'), value: ENUMS.STORE_RELEASE_VERDICT.MODERATE_REJECTION_RISK },
    { label: akMT('low'), value: ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK },
  ];

  const hasFilter = platform !== ALL_FILTER || verdict !== ALL_FILTER;

  return (
    <div className="mb-3.5 flex w-full flex-col rounded-xs border border-border bg-background">
      <div className="flex w-full flex-nowrap items-center justify-between gap-2.5 px-4.5 py-3.5">
        <div className="mr-1.75 flex min-w-0 flex-1 flex-col gap-1">
          <AkTypography variant="h5" tag="h1" data-test-store-release-readiness-title>
            {akMT('storeReleaseReadiness.pageTitle')}
          </AkTypography>

          <AkTypography
            variant="body2"
            color="textSecondary"
            data-test-store-release-readiness-description
          >
            {akMT('storeReleaseReadiness.pageDescription')}
          </AkTypography>
        </div>

        <div className="relative w-50 shrink-0">
          <AkIcon
            name="material-symbols:search"
            className="
              pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
              text-foreground-muted
            "
          />

          <AkInput
            value={searchText}
            onChange={(event) => search(event.target.value)}
            placeholder={akMT('searchQuery')}
            aria-label={akMT('searchQuery')}
            wrapperClassName="
              h-8
              [&_[data-slot=input-field]]:h-8 [&_[data-slot=input-field]]:rounded-xs
            "
            className="py-0 pr-0 pl-8 text-sm placeholder:text-sm"
            rightAdornment={
              query && (
                <AkIconButton size="small" aria-label={akMT('clear')} onClick={clearSearch}>
                  <AkIcon name="material-symbols:close" className="text-foreground-muted" />
                </AkIconButton>
              )
            }
            data-test-store-release-readiness-search-input
          />
        </div>
      </div>

      <AkDivider color="dark" />

      <div className="flex flex-wrap items-center gap-2.5 px-4.5 py-2.75">
        <FilterSelect
          title={akMT('platform')}
          options={platformOptions}
          value={platform}
          onChange={onPlatformChange}
          data-test-store-release-readiness-platform-select
        />

        <FilterSelect
          title={akMT('storeReleaseReadiness.rejectionRisk')}
          options={verdictOptions}
          value={verdict}
          onChange={onVerdictChange}
          data-test-store-release-readiness-rejection-risk-select
        />

        {hasFilter && (
          <div className="flex items-center gap-1.75">
            <AkDivider direction="vertical" color="dark" className="ml-1.75 h-8" />

            <AkButton
              variant="text"
              color="textSecondary"
              className="shadow-none hover:text-primary"
              leftIcon={<AkIcon name="material-symbols:close" className="mr-0.75 size-4" />}
              onClick={onClearFilters}
              data-test-store-release-readiness-clear-filter
            >
              <AkTypography tag="span" className="text-sm underline">
                {akMT('clearFilter')}
              </AkTypography>
            </AkButton>
          </div>
        )}
      </div>
    </div>
  );
}
