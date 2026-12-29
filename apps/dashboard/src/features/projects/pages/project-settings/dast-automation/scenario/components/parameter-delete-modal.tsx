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
import type { ApiScanParameter } from '@irene/api/services/dast-automation';

interface ParameterDeleteModalProps {
  open: boolean;
  scenarioName: string;
  parameter: ApiScanParameter;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirms that one parameter is to be removed, showing what it holds.
 *
 * @param props.open - Whether the dialog is open.
 * @param props.scenarioName - The scenario the parameter belongs to.
 * @param props.parameter - The parameter to remove.
 * @param props.deleting - Whether the removal is in flight.
 * @param props.onClose - Closes the dialog.
 * @param props.onConfirm - Removes the parameter.
 */
export function ParameterDeleteModal({
  open,
  scenarioName,
  parameter,
  deleting,
  onClose,
  onConfirm,
}: Readonly<ParameterDeleteModalProps>) {
  return (
    <AkModal open={open} onOpenChange={(next) => !next && onClose()}>
      <AkModalContent aria-describedby={undefined} data-test-scenario-delete-parameter>
        <AkModalHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

        <AkModalBody noGutter className="flex min-w-105 flex-col gap-3.5 p-5.25 pr-10.5">
          <AkTypography data-test-scenario-delete-parameter-text>
            {akMT('dastAutomation.parameterDeleteConfirm', { scenarioName })}
          </AkTypography>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-10.5">
              <AkTypography fontWeight="regular" color="neutral" className="min-w-18.75">
                {akMT('dastAutomation.inputType')}
              </AkTypography>

              <AkTypography>{parameter.name}</AkTypography>
            </div>

            <div className="flex items-center gap-10.5">
              <AkTypography fontWeight="regular" color="neutral" className="min-w-18.75">
                {akMT('dastAutomation.inputValue')}
              </AkTypography>

              <AkTypography>{parameter.value}</AkTypography>
            </div>
          </div>
        </AkModalBody>

        <AkModalFooter className="flex-col p-0">
          <AkDivider />

          <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
            <AkButton
              variant="outlined"
              color="neutral"
              disabled={deleting}
              onClick={onClose}
              data-test-scenario-delete-parameter-cancel
            >
              {akMT('cancel')}
            </AkButton>

            <AkButton
              loading={deleting}
              onClick={onConfirm}
              data-test-scenario-delete-parameter-confirm
            >
              {akMT('yesDelete')}
            </AkButton>
          </div>
        </AkModalFooter>
      </AkModalContent>
    </AkModal>
  );
}
