import { startTransition, useOptimistic } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';

import {
  SAVED_REPORT_SORTS,
  type SavedReportSort,
} from '@/features/reports/pages/saved-reports/arrange';

/** How long a search may be; nothing longer is worth matching. */
const SEARCH_MAX_LENGTH = 200;

/* Each order's name, read when the menu draws so it follows the active language. */
const SORT_LABEL: Record<SavedReportSort, () => string> = {
  updated: () => akMT('reportModule.savedReports.lastUpdated'),
  created: () => akMT('reportModule.savedReports.sortCreated'),
  name: () => akMT('reportModule.savedReports.sortName'),
};

interface SavedReportsToolbarProps {
  search: string;
  onSearchChange: (search: string) => Promise<void>;
  sort: SavedReportSort;
  onSortChange: (sort: SavedReportSort) => void;
}

/**
 * Above the Saved reports table: a search field on the left and the order
 * on the right. Escape in the field clears it.
 *
 * The field shows what was typed at once, while the change it makes to the
 * address is still under way, so a keystroke is never undone by the address
 * catching up.
 *
 * @param props.search - The search the address holds.
 * @param props.onSearchChange - Puts a new search in the address, settling once it is there.
 * @param props.sort - The order the list is in.
 * @param props.onSortChange - Receives a new order.
 */
export function SavedReportsToolbar({
  search,
  onSearchChange,
  sort,
  onSortChange,
}: Readonly<SavedReportsToolbarProps>) {
  const [shownSearch, showSearch] = useOptimistic(search);

  const changeSearch = (next: string) =>
    startTransition(async () => {
      showSearch(next);
      await onSearchChange(next);
    });

  return (
    <div className="flex flex-wrap items-center gap-2.5 p-4" data-test-saved-reports-toolbar>
      <AkInput
        type="search"
        value={shownSearch}
        maxLength={SEARCH_MAX_LENGTH}
        placeholder={akMT('reportModule.savedReports.searchLabel')}
        aria-label={akMT('reportModule.savedReports.searchLabel')}
        leftAdornment={
          <AkIcon
            name="lucide:search"
            aria-hidden
            className="size-4 shrink-0 text-foreground-muted"
          />
        }
        wrapperClassName="max-w-105 min-w-55 flex-1"
        fieldClassName="
          h-10 border-border bg-background shadow-none
          focus-within:border-neutral-600 focus-within:ring-0
        "
        className="
          pr-3 pl-2.5 text-base text-foreground
          placeholder:text-base placeholder:text-foreground-muted
          [&::-webkit-search-cancel-button]:appearance-none
        "
        onChange={(event) => changeSearch(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && changeSearch('')}
        data-test-saved-reports-search
      />

      <AkMenu>
        <AkMenuTrigger asChild>
          <AkButton
            variant="outlined"
            color="neutral"
            className="
              ml-auto h-10 border-border px-3.5 font-normal
              has-[>svg]:px-3.5
              hover:bg-neutral-100
              focus-visible:ring-2 focus-visible:ring-primary
              data-[state=open]:bg-neutral-100
            "
            data-test-saved-reports-sort
          >
            <span className="text-foreground-muted">{akMT('reportModule.savedReports.sort')}</span>

            <span className="font-semibold">{SORT_LABEL[sort]()}</span>

            <AkIcon
              name="lucide:chevron-down"
              aria-hidden
              className="size-3.5 text-foreground-muted"
            />
          </AkButton>
        </AkMenuTrigger>

        <AkMenuContent align="end" aria-label={akMT('reportModule.savedReports.sortOrder')}>
          {SAVED_REPORT_SORTS.map((option) => (
            <AkMenuItem
              key={option}
              role="menuitemradio"
              aria-checked={option === sort}
              className="gap-2.5 px-4 py-2"
              onSelect={() => onSortChange(option)}
              data-test-saved-reports-sort-option={option}
            >
              {/* The chosen order is ticked; the others keep the tick's space so the names line up. */}
              {option === sort ? (
                <AkIcon name="lucide:check" aria-hidden className="size-3.75 shrink-0" />
              ) : (
                <span aria-hidden="true" className="w-3.75 shrink-0" />
              )}

              {SORT_LABEL[option]()}
            </AkMenuItem>
          ))}
        </AkMenuContent>
      </AkMenu>
    </div>
  );
}
