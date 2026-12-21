import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

interface ClearFilterBarProps {
  shown: number;
  total: number;
  onClear: () => void;
}

/**
 * The row that says how far the filters have narrowed the listing, and clears them.
 *
 * `total` is how many projects the organization holds unfiltered, which is
 * remembered from the last unfiltered page rather than asked for again.
 *
 * @param props.shown - How many projects match what is filtered.
 * @param props.total - How many there are in all.
 * @param props.onClear - Returns every filter to All, in one go.
 */
export function ClearFilterBar({ shown, total, onClear }: Readonly<ClearFilterBarProps>) {
  return (
    <div
      className="flex w-full items-center border-b border-neutral-300 px-4.5 py-2"
      data-test-project-list-clear-filter-bar
    >
      <AkTypography tag="span">
        <AkMessageTranslate
          id="resultsSummary"
          values={{ shown, total, label: akMT('projects') }}
        />
      </AkTypography>

      <AkDivider direction="vertical" color="dark" className="mx-2.5 h-5" />

      <AkButton
        variant="text"
        color="neutral"
        noPadding
        leftIcon={<AkIcon name="material-symbols:close" className="mr-0.75 size-4" />}
        onClick={onClear}
        className="h-auto text-sm text-foreground-muted underline hover:text-primary"
        data-test-project-list-clear-filter
      >
        {akMT('clearFilter')}
      </AkButton>
    </div>
  );
}
