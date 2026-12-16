import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';

type CategoryFilterProps = {
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

/**
 * What the trigger says has been chosen: the first category alphabetically,
 * and how many more.
 *
 * @param selected - The categories chosen.
 * @returns The summary, or nothing when none is chosen.
 */
const summaryOf = (selected: string[]) => {
  const [first] = [...selected].sort((a, b) => a.localeCompare(b));

  return selected.length > 1 ? `${first} + ${String(selected.length - 1)}` : first;
};

/**
 * Narrows the assessment table to any number of categories, each ticked in a
 * searchable list that stays open while the user picks.
 *
 * @param props.options - Every category the scan's checks fall under.
 * @param props.selected - The categories chosen.
 * @param props.onChange - Called with the categories chosen after each tick.
 */
export function CategoryFilter({ options, selected, onChange }: Readonly<CategoryFilterProps>) {
  const [query, setQuery] = useState('');

  const term = query.trim().toLowerCase();
  const shown = term ? options.filter((option) => option.toLowerCase().includes(term)) : options;
  const summary = summaryOf(selected);

  const toggle = (option: string) =>
    onChange(
      selected.includes(option)
        ? selected.filter((chosen) => chosen !== option)
        : [...selected, option]
    );

  return (
    <AkPopover onOpenChange={(open) => !open && setQuery('')}>
      <AkPopoverTrigger
        className="
          flex h-8 max-w-full min-w-0 cursor-pointer items-center gap-1 overflow-hidden rounded-xs
          border border-border bg-transparent px-2 text-sm whitespace-nowrap text-foreground
          outline-none
          hover:border-border-strong
          focus-visible:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/50
        "
        data-test-store-release-readiness-category-filter
      >
        <span className="flex items-center gap-1.75">
          <AkIcon name="material-symbols:filter-list" className="size-4.5 text-primary" />

          <AkTypography tag="span" className="text-sm">
            {akMT('storeReleaseReadiness.categoryFilter')}
          </AkTypography>
        </span>

        {summary && (
          <span className="flex min-w-0 items-center gap-1">
            <AkTypography tag="span" className="text-sm">
              -
            </AkTypography>

            <AkTypography tag="span" fontWeight="medium" noWrap className="text-sm">
              {summary}
            </AkTypography>
          </span>
        )}
      </AkPopoverTrigger>

      <AkPopoverContent
        className="
          w-max max-w-[calc(100vw-24px)] min-w-(--radix-popover-trigger-width) p-0 font-sans
          text-foreground
        "
      >
        <div className="p-2">
          <AkInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={akMT('storeReleaseReadiness.searchCategories')}
            aria-label={akMT('storeReleaseReadiness.searchCategories')}
          />
        </div>

        <div
          className="max-h-62.5 overflow-y-auto"
          role="group"
          aria-label={akMT('storeReleaseReadiness.categoryFilter')}
        >
          {shown.length === 0 && (
            <AkTypography color="textSecondary" className="px-3 py-2">
              {akMT('noResultsFound')}
            </AkTypography>
          )}

          {shown.map((option) => (
            <label
              key={option}
              className="
                flex w-full cursor-pointer items-center gap-1.75 px-2.75 py-1.75
                hover:bg-hover-light
              "
              data-test-store-release-readiness-category-filter-option={option}
            >
              <AkCheckbox
                checked={selected.includes(option)}
                onCheckedChange={() => toggle(option)}
              />

              <AkTypography tag="span" noWrap>
                {option}
              </AkTypography>
            </label>
          ))}
        </div>
      </AkPopoverContent>
    </AkPopover>
  );
}
