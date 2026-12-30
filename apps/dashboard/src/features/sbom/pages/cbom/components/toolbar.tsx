import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';

interface CbomToolbarProps {
  searchText: string;
  onSearch: (text: string) => void;
}

/**
 * The search field over the list. What else narrows it is in the headers of its columns.
 *
 * @param props.searchText - What the search field reads.
 * @param props.onSearch - Called with the text as it is typed.
 */
export function CbomToolbar({ searchText, onSearch }: Readonly<CbomToolbarProps>) {
  return (
    <div className="px-3.5 py-2.5" data-test-cbom-toolbar>
      <AkInput
        type="search"
        aria-label={akMT('sbomModule.cbom.searchPlaceholder')}
        placeholder={akMT('sbomModule.cbom.searchPlaceholder')}
        value={searchText}
        onChange={(event) => onSearch(event.target.value)}
        leftAdornment={
          <AkIcon name="material-symbols:search" className="size-4.5 text-foreground-muted" />
        }
        className="pr-1.75 pl-1.75"
        wrapperClassName="
          w-67.5
          *:data-[slot=input-field]:h-8.75 *:data-[slot=input-field]:rounded-xs
          *:data-[slot=input-field]:border-border *:data-[slot=input-field]:shadow-none
        "
        data-test-cbom-search
      />
    </div>
  );
}
