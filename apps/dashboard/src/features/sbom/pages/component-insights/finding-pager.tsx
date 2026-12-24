import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';

/** A place in the list in two digits, so the pager keeps its width past the ninth. */
const twoDigits = (value: number) => String(value).padStart(2, '0');

/** Props for the `StepButton` component. */
interface StepButtonProps {
  direction: 'previous' | 'next';
  isAtEnd: boolean;
  onStep: () => void;
}

/**
 * Previous or next. At the end of the list it stays focusable and does nothing:
 * a button the browser disables loses the focus of whoever just pressed it.
 */
function StepButton({ direction, isAtEnd, onStep }: Readonly<StepButtonProps>) {
  return (
    <AkIconButton
      variant="outlined"
      size="small"
      aria-label={akMT(direction)}
      aria-disabled={isAtEnd}
      onClick={() => !isAtEnd && onStep()}
      className="
        rounded-lg border-border-subtle p-0.75
        aria-disabled:cursor-default aria-disabled:text-foreground-disabled
        aria-disabled:hover:shadow-none
      "
      data-test-sbom-finding-pager-previous={direction === 'previous' || undefined}
      data-test-sbom-finding-pager-next={direction === 'next' || undefined}
    >
      <AkIcon
        name={
          direction === 'previous'
            ? 'material-symbols:chevron-left'
            : 'material-symbols:chevron-right'
        }
      />
    </AkIconButton>
  );
}

/** Props for the `SbomFindingPager` component. */
interface SbomFindingPagerProps {
  /** The place of the open one, counted from 1. */
  position: number;
  total: number;
  onPositionChange: (position: number) => void;
}

/**
 * Steps through a component's vulnerabilities, or jumps to the one whose place
 * is typed in. What is typed counts on Enter and on leaving the box: a place
 * past either end is the end, and one that is not a whole number is forgotten.
 *
 * @param props.position - The place of the open one.
 * @param props.total - How many there are.
 * @param props.onPositionChange - Called with the place to open.
 */
export function SbomFindingPager({
  position,
  total,
  onPositionChange,
}: Readonly<SbomFindingPagerProps>) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) {
      return;
    }

    setDraft(null);

    const typed = Number(draft);

    if (draft.trim() !== '' && Number.isInteger(typed)) {
      onPositionChange(Math.min(Math.max(typed, 1), total));
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-1.75" data-test-sbom-finding-pager>
      <StepButton
        direction="previous"
        isAtEnd={position <= 1}
        onStep={() => onPositionChange(position - 1)}
      />

      <div className="flex items-center gap-2.75">
        <AkTypography fontWeight="medium">{akMT('vulnerability')}</AkTypography>

        <AkInput
          type="number"
          min={1}
          max={total}
          value={draft ?? twoDigits(position)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => event.key === 'Enter' && commit()}
          aria-label={akMT('knoxIq.findingPosition')}
          wrapperClassName="
            w-10
            [&_[data-slot=input-field]]:h-6.25 [&_[data-slot=input-field]]:rounded-xs
          "
          className="
            [appearance:textfield] px-1 py-0 text-center
            [&::-webkit-inner-spin-button]:appearance-none
            [&::-webkit-outer-spin-button]:appearance-none
          "
          data-test-sbom-finding-pager-position
        />

        <AkTypography
          fontWeight="medium"
          className="whitespace-nowrap"
          data-test-sbom-finding-pager-total
        >
          {akMT('knoxIq.findingOf', { total: twoDigits(total) })}
        </AkTypography>
      </div>

      <StepButton
        direction="next"
        isAtEnd={position >= total}
        onStep={() => onPositionChange(position + 1)}
      />
    </div>
  );
}
