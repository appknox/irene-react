import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';

import { SAVED_REPORT_SORTS, type SavedReportSort } from '../arrange';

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
  onSearchChange: (search: string) => void;
  sort: SavedReportSort;
  onSortChange: (sort: SavedReportSort) => void;
}

/**
 * Above the Saved reports table: a search field on the left and the order
 * on the right. Escape in the field clears it.
 *
 * @param props.search - What is typed in the search field.
 * @param props.onSearchChange - Receives what is typed.
 * @param props.sort - The order the list is in.
 * @param props.onSortChange - Receives a new order.
 */
export function SavedReportsToolbar({
  search,
  onSearchChange,
  sort,
  onSortChange,
}: Readonly<SavedReportsToolbarProps>) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 p-4" data-test-saved-reports-toolbar>
      <label
        className="
          flex h-10 max-w-105 min-w-55 flex-1 cursor-text items-center gap-2.5 rounded-sm border
          border-border bg-background px-3 transition-colors
          focus-within:border-neutral-600
        "
      >
        <AkIcon
          name="lucide:search"
          aria-hidden
          className="size-4 shrink-0 text-foreground-muted"
        />

        <input
          type="search"
          value={search}
          maxLength={SEARCH_MAX_LENGTH}
          placeholder={akMT('reportModule.savedReports.searchLabel')}
          aria-label={akMT('reportModule.savedReports.searchLabel')}
          className="
            min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-foreground outline-none
            placeholder:text-foreground-muted
            [&::-webkit-search-cancel-button]:appearance-none
          "
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && onSearchChange('')}
          data-test-saved-reports-search
        />
      </label>

      <AkMenu>
        <AkMenuTrigger asChild>
          <button
            type="button"
            className="
              ml-auto flex h-10 cursor-pointer items-center gap-2 rounded-sm border border-border
              bg-background px-3.5 text-base text-foreground outline-none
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
          </button>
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
