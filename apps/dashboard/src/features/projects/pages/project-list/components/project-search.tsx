import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';

// The field is 32px, so it lines up with the filter triggers and the view buttons.
const FIELD_HEIGHT = '[&_[data-slot=input-field]]:h-8';

/** How long typing has to stop before the search is sent. */
const SEARCH_DEBOUNCE_MS = 500;

/** How many characters have to be typed before a search is sent. */
const SEARCH_MIN_LENGTH = 3;

interface ProjectSearchProps {
  query: string;
  onSearch: (query: string) => void;
}

/**
 * The search box above the listing, which matches on package name.
 *
 * A search is sent once typing pauses, and only once it is long enough to
 * narrow anything: below that the results already on screen stay. Clearing the
 * field is reported at once, so the full list comes back without a wait.
 *
 * @param props.query - The search the listing is showing.
 * @param props.onSearch - Called with the text to search for, or an empty string to clear it.
 */
export function ProjectSearch({ query, onSearch }: Readonly<ProjectSearchProps>) {
  const [searchQuery, setSearchQuery] = useState(query);
  const searchAfterTypingStops = useDebouncedCallback(onSearch, SEARCH_DEBOUNCE_MS);

  // The field follows every keystroke, but only a search worth sending is queued.
  const changeSearchQuery = (next: string) => {
    setSearchQuery(next);

    const trimmed = next.trim();
    const tooShortToSearch = trimmed !== '' && trimmed.length < SEARCH_MIN_LENGTH;

    if (trimmed !== query && !tooShortToSearch) {
      searchAfterTypingStops.send(trimmed);
    }
  };

  // Sent at once, dropping a waiting search that would otherwise narrow the list again.
  const clearSearch = () => {
    setSearchQuery('');
    searchAfterTypingStops.cancel();

    if (query) {
      onSearch('');
    }
  };

  return (
    <div className="relative w-50 max-w-full">
      <AkIcon
        name="material-symbols:search"
        className="
          pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
          text-foreground-muted
        "
      />

      <AkInput
        value={searchQuery}
        onChange={(event) => changeSearchQuery(event.target.value)}
        placeholder={akMT('searchQuery')}
        aria-label={akMT('searchQuery')}
        wrapperClassName={FIELD_HEIGHT}
        className="py-0 pr-0 pl-8 text-sm placeholder:text-sm"
        rightAdornment={
          searchQuery && (
            <AkIconButton
              size="small"
              onClick={clearSearch}
              aria-label={akMT('clear')}
              className="mr-0.75 text-foreground-muted"
              data-test-project-search-clear
            >
              <AkIcon name="material-symbols:close" className="size-4.5" />
            </AkIconButton>
          )
        }
        data-test-project-search-input
      />
    </div>
  );
}
