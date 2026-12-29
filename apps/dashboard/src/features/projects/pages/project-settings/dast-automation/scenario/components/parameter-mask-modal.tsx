import {
  AkModal,
  AkModalBody,
  AkModalContent,
  AkModalFooter,
  AkModalHeader,
} from '@irene/ui/ak-modal';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkTypography } from '@irene/ui/ak-typography';

interface ParameterMaskModalProps {
  open: boolean;
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirms that one parameter's value is to be masked.
 *
 * Masking cannot be undone, so the dialog says so before the value is written.
 *
 * @param props.open - Whether the dialog is open.
 * @param props.saving - Whether the save is in flight.
 * @param props.onClose - Closes the dialog.
 * @param props.onConfirm - Masks the value.
 */
export function ParameterMaskModal({
  open,
  saving,
  onClose,
  onConfirm,
}: Readonly<ParameterMaskModalProps>) {
  return (
    <AkModal open={open} onOpenChange={(next) => !next && onClose()}>
      <AkModalContent aria-describedby={undefined} data-test-scenario-mask-parameter>
        <AkModalHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

        <AkModalBody noGutter className="flex max-w-105 flex-col gap-3.5 p-5.25 pr-10.5">
          <AkTypography data-test-scenario-mask-parameter-text>
            {akMT('dastAutomation.maskParameterText')}
          </AkTypography>
        </AkModalBody>

        <AkModalFooter className="flex-col p-0">
          <AkDivider />

          <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
            <AkButton
              variant="outlined"
              color="neutral"
              disabled={saving}
              onClick={onClose}
              data-test-scenario-mask-parameter-cancel
            >
              {akMT('cancel')}
            </AkButton>

            <AkButton
              loading={saving}
              onClick={onConfirm}
              data-test-scenario-mask-parameter-confirm
            >
              {akMT('yesSecure')}
            </AkButton>
          </div>
        </AkModalFooter>
      </AkModalContent>
    </AkModal>
  );
}
