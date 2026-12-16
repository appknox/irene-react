import { useRef, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkPopover, AkPopoverAnchor, AkPopoverContent } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiServiceNowTable } from '@irene/api/services/integration';

interface TableSearchProps {
  query: string;
  suggestions: ApiServiceNowTable[];
  isSearching: boolean;
  error: string | null;
  selected: ApiServiceNowTable | null;
  onQueryChange: (query: string) => void;
  onSelect: (table: ApiServiceNowTable) => void;
  onClear: () => void;
}

/**
 * The instance's own table, searched for by name.
 *
 * The dropdown opens on focus and says what it has, as irene's autocomplete
 * does: it is searching, it has nothing to show, or it failed. Once a table is
 * chosen the field shows it and offers only the way to clear it, because the
 * columns and the mapping below belong to the table that was chosen.
 *
 * @param props.query - What has been typed.
 * @param props.suggestions - The tables matching it.
 * @param props.isSearching - Whether a search is pending, the typing it waits on included.
 * @param props.error - The error the request failed with, where it did.
 * @param props.selected - The table chosen, where one has been.
 * @param props.onQueryChange - Called as the typing changes.
 * @param props.onSelect - Called with the chosen table.
 * @param props.onClear - Called to drop the choice and search again.
 */
export function ServiceNowTableSearch({
  query,
  suggestions,
  isSearching,
  error,
  selected,
  onQueryChange,
  onSelect,
  onClear,
}: Readonly<TableSearchProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);

  if (selected) {
    return (
      <div className="relative w-80">
        <AkInput
          readOnly
          value={selected.label}
          className="pr-10"
          data-test-service-now-selected-table
        />

        <AkIconButton
          type="button"
          className="-translate-y-1/2 absolute top-1/2 right-1"
          onClick={onClear}
          aria-label={akMT('clear')}
          data-test-service-now-clear-table
        >
          <AkIcon name="material-symbols:close" />
        </AkIconButton>
      </div>
    );
  }

  /* The field is the anchor, not the trigger, so typing in it reads as an interaction outside. */
  const keepOpenWhenOnTheField = (event: {
    target: EventTarget | null;
    preventDefault: () => void;
  }) => {
    if (anchor.current?.contains(event.target as Node)) {
      event.preventDefault();
    }
  };

  const chooseTable = (table: ApiServiceNowTable) => {
    setIsOpen(false);
    onSelect(table);
  };

  return (
    /*
      Drawn in a portal: the panel this sits in scrolls, and an absolute list
      inside it is clipped by that rather than laid over the page.
    */
    <AkPopover open={isOpen} onOpenChange={setIsOpen}>
      <AkPopoverAnchor asChild>
        <div ref={anchor} className="w-80">
          <AkInput
            value={query}
            placeholder={akMT('serviceNow.searchCustomTablePlaceholder')}
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => setIsOpen(true)}
            rightAdornment={
              query === '' ? undefined : (
                <AkIconButton
                  type="button"
                  onClick={onClear}
                  aria-label={akMT('clear')}
                  data-test-service-now-clear-table
                >
                  <AkIcon name="material-symbols:close" />
                </AkIconButton>
              )
            }
            data-test-service-now-table-search
          />
        </div>
      </AkPopoverAnchor>

      {/* Unmounted rather than animated out: its contents would otherwise change as it closes. */}
      {isOpen && (
        <AkPopoverContent
          sideOffset={4}
          className="max-h-60 w-(--radix-popover-trigger-width) overflow-auto p-0 py-1"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={keepOpenWhenOnTheField}
          onFocusOutside={keepOpenWhenOnTheField}
          data-test-service-now-table-suggestions
        >
          {isSearching && (
            <AkTypography
              variant="body2"
              color="textPrimary"
              className="px-3 py-1.5"
              data-test-service-now-table-loading
            >
              {akMT('loading')}
            </AkTypography>
          )}

          {!isSearching && error !== null && (
            <AkAlert variant="error" data-test-service-now-table-error>
              <AkAlertDescription>{error}</AkAlertDescription>
            </AkAlert>
          )}

          {!isSearching && error === null && suggestions.length === 0 && (
            <AkTypography
              variant="body2"
              color="textPrimary"
              className="px-3 py-1.5"
              data-test-service-now-table-empty
            >
              {akMT('noMatchingItems')}
            </AkTypography>
          )}

          {!isSearching && error === null && suggestions.length > 0 && (
            <ul>
              {suggestions.map((table) => (
                <li key={table.name}>
                  <button
                    type="button"
                    className="
                      flex w-full flex-col px-3 py-1.5 text-left
                      hover:bg-background-subtle
                    "
                    onClick={() => chooseTable(table)}
                    data-test-service-now-table-suggestion
                  >
                    <AkTypography variant="body2">{table.label}</AkTypography>

                    <AkTypography color="textSecondary">{table.name}</AkTypography>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </AkPopoverContent>
      )}
    </AkPopover>
  );
}
