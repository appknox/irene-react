import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkTypography } from '@irene/ui/ak-typography';
import SeverityResetSuccess from '@irene/ui/svgs/severity-reset-success.svg?react';

import { SuccessPanel } from './success-panel';
import type { ResetConfirmProps } from './types';

interface ResetConfirmPanelProps extends ResetConfirmProps {
  title: string;
  successMessage: string;
}

/**
 * A reset confirmed by a yes and a cancel, for a screen that clears an override
 * one way.
 *
 * Handed to the drawer through `renderResetConfirm`. A screen that offers more
 * than one way to clear, or that explains what clearing leaves behind, draws its
 * own panel against the same props rather than using this one.
 *
 * @param props.title - What the reader is asked.
 * @param props.successMessage - What is said once the override is cleared.
 * @param props.onReset - Clears the override.
 * @param props.onCancel - Leaves the confirmation, back to the details.
 * @param props.isResetting - Whether the clearing is in flight.
 * @param props.isReset - Whether it has been cleared.
 */
export function ResetConfirm({
  title,
  successMessage,
  onReset,
  onCancel,
  isResetting,
  isReset,
}: Readonly<ResetConfirmPanelProps>) {
  if (isReset) {
    return (
      <SuccessPanel
        message={successMessage}
        illustration={<SeverityResetSuccess aria-hidden="true" />}
        testId="reset"
      />
    );
  }

  return (
    <div data-test-override-drawer-reset-confirm>
      <AkTypography variant="h5" fontWeight="medium" className="p-3.5">
        {title}
      </AkTypography>

      <AkDivider color="dark" />

      <div className="flex items-center gap-2.5 bg-background p-3.5 shadow-4">
        <AkButton
          loading={isResetting}
          disabled={isResetting}
          onClick={() => onReset()}
          data-test-override-drawer-reset-confirm-action={akMT('yes')}
        >
          {akMT('yes')}
        </AkButton>

        <AkButton
          variant="outlined"
          color="neutral"
          disabled={isResetting}
          onClick={onCancel}
          data-test-override-drawer-reset-confirm-action={akMT('cancel')}
        >
          {akMT('cancel')}
        </AkButton>
      </div>
    </div>
  );
}
