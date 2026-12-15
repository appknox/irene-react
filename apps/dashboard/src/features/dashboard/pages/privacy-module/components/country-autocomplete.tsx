import { useId } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';

/** How many matches the list shows at once, so a bare query does not draw the whole world. */
const MAX_MATCHES = 50;

interface CountryAutocompleteProps {
  query: string;
  onQueryChange: (query: string) => void;
  options: Array<{ code: string; name: string }>;
  onSelect: (code: string) => void;
}

/**
 * Finds a country by name.
 *
 * The list is drawn only while something is typed: it holds every country, and
 * a reader who has typed nothing is choosing from a map, not a list.
 *
 * The text being searched for is held by the tab, so cancelling a change clears
 * it along with everything else the tab was holding.
 *
 * @param props.query - The text being searched for.
 * @param props.onQueryChange - Called with the text as it is typed.
 * @param props.options - The countries that can still be chosen.
 * @param props.onSelect - Called with the country's code.
 */
export function CountryAutocomplete({
  query,
  onQueryChange,
  options,
  onSelect,
}: Readonly<CountryAutocompleteProps>) {
  const listId = useId();

  const matches =
    query === ''
      ? []
      : options
          .filter((option) => option.name.toLowerCase().includes(query.toLowerCase()))
          .slice(0, MAX_MATCHES);

  return (
    <div className="relative w-full py-3.5">
      <AkInput
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={akMT('privacyModule.searchCountries')}
        role="combobox"
        aria-expanded={matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label={akMT('privacyModule.searchCountries')}
        data-test-privacy-country-search
      />

      {matches.length > 0 && (
        <ul
          id={listId}
          className={`
            absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-sm border border-border
            bg-background py-1 shadow-2
          `}
          data-test-privacy-country-options
        >
          {matches.map((option) => (
            <li key={option.code}>
              <button
                type="button"
                className="w-full cursor-pointer px-3.5 py-1.75 text-left hover:bg-hover-light"
                onClick={() => {
                  onSelect(option.code);
                  onQueryChange('');
                }}
                data-test-privacy-country-option
              >
                <AkTypography>{option.name}</AkTypography>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
