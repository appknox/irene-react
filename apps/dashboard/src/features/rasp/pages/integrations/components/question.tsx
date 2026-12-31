import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';

import { FormError } from './form-error';

/** Props for `Question`. */
interface QuestionProps {
  text: string;
  confirmText: string;
  cancelText?: string;
  isWorking: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * What a panel asks before something that cannot be undone. A refusal is said
 * in the panel, which stays open.
 *
 * @param props.text - What will happen.
 * @param props.confirmText - The button that does it.
 * @param props.cancelText - The button that does not; "Cancel" unless given.
 * @param props.isWorking - Whether it is being done.
 * @param props.error - Why it was refused.
 * @param props.onConfirm - Does it.
 * @param props.onCancel - Leaves everything as it is.
 */
export const Question = ({
  text,
  confirmText,
  cancelText = akMT('cancel'),
  isWorking,
  error,
  onConfirm,
  onCancel,
}: Readonly<QuestionProps>) => (
  <>
    <AkDrawerBody className="flex flex-col gap-4">
      <AkTypography breakWord>{text}</AkTypography>
      {error && <FormError text={error} />}
    </AkDrawerBody>

    <AkDrawerFooter>
      <AkButton loading={isWorking} onClick={onConfirm}>
        {confirmText}
      </AkButton>

      <AkButton variant="outlined" color="neutral" onClick={onCancel}>
        {cancelText}
      </AkButton>
    </AkDrawerFooter>
  </>
);
