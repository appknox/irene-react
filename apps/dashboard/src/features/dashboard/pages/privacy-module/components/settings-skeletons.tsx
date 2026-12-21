import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** The label widths the rows cycle through, so a list does not read as one block. */
const LABEL_WIDTHS = ['140px', '96px', '180px', '112px', '160px'];

/** How many rows a placeholder list stands at, which fills the panel on a laptop. */
const OPTION_ROWS = 8;

/**
 * The tab strip while it is not yet known which tabs the organization has.
 *
 * It is built from the strip's own geometry — a 40px row over a rule, each tab
 * padded by 16px — so the panel is not resized once the answer arrives.
 */
export function SettingsTabsSkeleton() {
  return (
    <div
      className="flex h-10 shrink-0 items-center border-b border-border"
      data-test-privacy-settings-tabs-skeleton
    >
      <span className="flex h-full items-center px-4">
        <AkSkeleton variant="rounded" width="28px" height="14px" />
      </span>

      <span className="flex h-full items-center px-4">
        <AkSkeleton variant="rounded" width="96px" height="14px" />
      </span>
    </div>
  );
}

/**
 * A switch whose position is not yet known.
 *
 * Drawn at the track's own footprint, margins included, so the header beside it
 * does not move when the switch takes its place.
 */
export function SettingsToggleSkeleton() {
  return (
    <AkSkeleton
      variant="rounded"
      className="m-1.5 h-4.25 w-8.5 rounded-full"
      data-test-privacy-settings-toggle-skeleton
    />
  );
}

/**
 * A text field whose contents depend on a response, drawn at the field's height.
 */
export function SettingsFieldSkeleton() {
  return (
    <div className="w-full py-3.5">
      <AkSkeleton
        variant="rounded"
        className="h-9 w-full"
        data-test-privacy-settings-field-skeleton
      />
    </div>
  );
}

/**
 * A list of tick boxes that has not arrived.
 *
 * Each row stands at the 32px a real one occupies, with the box where the box
 * will be: inset by the 2px that centres it in the 21px slot, less the 6px the
 * row is pulled left by.
 */
export function SettingsOptionListSkeleton() {
  return (
    <div data-test-privacy-settings-option-list-skeleton>
      {Array.from({ length: OPTION_ROWS }, (_item, row) => (
        <div key={`option-${row}`} className="flex h-8 items-center">
          <AkSkeleton variant="rounded" className="mx-0.5 size-4 rounded-xs" />

          <AkSkeleton
            variant="rounded"
            className="ml-2"
            width={LABEL_WIDTHS[row % LABEL_WIDTHS.length]}
            height="14px"
          />
        </div>
      ))}
    </div>
  );
}
