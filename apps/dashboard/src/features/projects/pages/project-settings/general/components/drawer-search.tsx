import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';

import { SEARCH_DEBOUNCE_MS } from '@/features/projects/pages/project-settings/utils/access-list';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

interface DrawerSearchProps {
  query: string;
  placeholder: string;
  onSearch: (query: string) => void;
}

/**
 * The search box above a drawer's list.
 *
 * A search is sent once typing pauses, so a list is not read again on every
 * keystroke. Clearing the field is reported at once, dropping a waiting search
 * that would otherwise narrow the list again.
 *
 * @param props.query - The search the list is showing.
 * @param props.placeholder - What is being searched for, in the reader's own words.
 * @param props.onSearch - Called with the text to search for, or an empty string to clear it.
 */
export function DrawerSearch({ query, placeholder, onSearch }: Readonly<DrawerSearchProps>) {
  const [typedQuery, setTypedQuery] = useState(query);
  const searchAfterTypingStops = useDebouncedCallback(onSearch, SEARCH_DEBOUNCE_MS);

  const changeSearch = (next: string) => {
    setTypedQuery(next);
    searchAfterTypingStops.send(next.trim());
  };

  const clearSearch = () => {
    setTypedQuery('');
    searchAfterTypingStops.cancel();

    if (query !== '') {
      onSearch('');
    }
  };

  return (
    <div className="relative w-full">
      <AkIcon
        name="material-symbols:search"
        className="
          pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
          text-foreground-muted
        "
      />

      <AkInput
        value={typedQuery}
        onChange={(event) => changeSearch(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-8"
        rightAdornment={
          typedQuery && (
            <AkIconButton
              size="small"
              onClick={clearSearch}
              aria-label={akMT('clear')}
              className="mr-0.75 text-foreground-muted"
              data-test-drawer-search-clear
            >
              <AkIcon name="material-symbols:close" className="size-4.5" />
            </AkIconButton>
          )
        }
        data-test-drawer-search-input
      />
    </div>
  );
}
