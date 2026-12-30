import { useId, useRef, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';

import { INVENTORY_MIN_SEARCH_LENGTH } from '@/features/sbom/utils/list-params';

/** Props for the `SbomInventorySearchBar` component. */
interface SbomInventorySearchBarProps {
  /** The search as typed. */
  text: string;
  onTextChange: (text: string) => void;
  onClear: () => void;
  /** The filter drawn at the other end of the bar. */
  children: ReactNode;
}

/**
 * The inventory's search box, with a hint while it holds too few characters to
 * search for, beside its filter.
 *
 * @param props.text - The search as typed.
 * @param props.onTextChange - Called with the text as it is typed.
 * @param props.onClear - Called when "Clear" is pressed.
 * @param props.children - The filter.
 */
export function SbomInventorySearchBar({
  text,
  onTextChange,
  onClear,
  children,
}: Readonly<SbomInventorySearchBarProps>) {
  const hintId = useId();
  const box = useRef<HTMLInputElement>(null);
  const length = text.trim().length;
  const isTooShort = length > 0 && length < INVENTORY_MIN_SEARCH_LENGTH;

  return (
    <div
      className="
        flex w-full items-start justify-between gap-1.75 border border-b-0 border-border
        bg-background px-5.25 py-3.5
      "
      data-test-sbom-inventory-search
    >
      <div className="flex w-90 max-w-full min-w-0 flex-col gap-1">
        <div className="relative">
          <AkIcon
            name="material-symbols:search"
            className="
              pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
              text-foreground-muted
            "
          />

          <AkInput
            ref={box}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder={akMT('sbomModule.componentInventory.searchPlaceholder')}
            aria-label={akMT('sbomModule.componentInventory.searchPlaceholder')}
            aria-describedby={isTooShort ? hintId : undefined}
            wrapperClassName="[&_[data-slot=input-field]]:rounded-xs"
            className="pr-1 pl-8"
            rightAdornment={
              text && (
                <AkButton
                  variant="text"
                  leftIcon={<AkIcon name="material-symbols:close" className="size-4" />}
                  className="gap-1 pr-1"
                  onClick={() => {
                    onClear();
                    /* The button goes with the text, and would take the focus with it. */
                    box.current?.focus();
                  }}
                  data-test-sbom-inventory-search-clear
                >
                  {akMT('clear')}
                </AkButton>
              )
            }
            data-test-sbom-inventory-search-input
          />
        </div>

        {isTooShort && (
          <AkTypography
            id={hintId}
            color="textSecondary"
            className="text-sm"
            data-test-sbom-inventory-search-hint
          >
            {akMT('sbomModule.componentInventory.minSearchLengthHint')}
          </AkTypography>
        )}
      </div>

      {children}
    </div>
  );
}
