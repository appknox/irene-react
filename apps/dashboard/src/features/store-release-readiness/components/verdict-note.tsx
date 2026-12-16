import type { ReactElement } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

type VerdictNoteProps = {
  enabled: boolean;
  children: ReactElement;
};

/**
 * Explains, on hover or focus of the verdict it wraps, that the verdict is a
 * risk indicator rather than a prediction of the store's review. The verdict
 * itself is the trigger, so it must take focus and carry
 * `data-test-store-release-readiness-verdict-note`; the note becomes its
 * accessible description while open.
 *
 * @param props.enabled - Whether the verdict carries the note; a pending one does not.
 * @param props.children - The verdict, one element that receives the handlers.
 */
export function VerdictNote({ enabled, children }: Readonly<VerdictNoteProps>) {
  return (
    <AkTooltip
      arrow
      side="bottom"
      disabled={!enabled}
      title={
        <AkTypography
          variant="body2"
          color="inherit"
          className="w-60 p-1.75 whitespace-normal"
          data-test-store-release-readiness-verdict-note-tooltipContent
        >
          {akMT('storeReleaseReadiness.verdictNote')}
        </AkTypography>
      }
    >
      {children}
    </AkTooltip>
  );
}
