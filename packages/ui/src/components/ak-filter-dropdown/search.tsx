import { useState, type ComponentProps } from 'react';

import { akMT } from '@irene/translations/intl';

import { useAkFilterDropdown } from '@irene/ui/ak-filter-dropdown/context';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { cn } from '@irene/ui/cn';

import { FIELD_RESET } from './helpers';

interface AkFilterDropdownSearchProps extends Omit<
  ComponentProps<typeof AkInput>,
  'onChange' | 'wrapperClassName' | 'value'
> {
  placeholder: string;
  value?: string;
  onSearch: (text: string) => void;
}

/**
 * A field above the list, for a filter with more options than can be read.
 *
 * The panel is taken down when it closes, so a caller that holds what was
 * searched for passes it back as `value`: the field then reads it again when
 * the filter is opened next, rather than looking empty over a narrowed list.
 *
 * @param props.placeholder - What the field reads while it is empty, and its accessible name.
 * @param props.value - What was searched for, for a caller that holds it.
 * @param props.onSearch - Called with what is typed, and with nothing when the field is cleared.
 */
function AkFilterDropdownSearch({
  placeholder,
  value,
  onSearch,
  className,
  ...props
}: Readonly<AkFilterDropdownSearchProps>) {
  const { testId } = useAkFilterDropdown();
  const [ownText, setOwnText] = useState(value ?? '');
  const text = value ?? ownText;

  const search = (next: string) => {
    setOwnText(next);
    onSearch(next);
  };

  return (
    <div className="relative border-b border-divider" data-slot="filter-dropdown-search">
      <AkIcon
        name="material-symbols:search"
        className="
          pointer-events-none absolute top-1/2 left-2.75 size-4.5 -translate-y-1/2
          text-foreground-muted
        "
      />

      <AkInput
        placeholder={placeholder}
        aria-label={placeholder}
        value={text}
        onChange={(event) => search(event.target.value)}
        wrapperClassName={FIELD_RESET}
        className={cn('pl-8.5 text-sm placeholder:text-sm', text !== '' && 'pr-8.5', className)}
        data-test-ak-filter-dropdown-search={testId}
        {...props}
      />

      {text !== '' && (
        <AkIconButton
          size="small"
          aria-label={akMT('clear')}
          onClick={() => search('')}
          className="absolute top-1/2 right-1.75 size-5 -translate-y-1/2"
          data-test-ak-filter-dropdown-search-clear={testId}
        >
          <AkIcon name="material-symbols:close" className="size-4 text-foreground-muted" />
        </AkIconButton>
      )}
    </div>
  );
}

export { AkFilterDropdownSearch };
