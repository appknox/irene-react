import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

interface IntegrationDeleteConfirmProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

/**
 * The step that asks before an integration's configuration is removed.
 *
 * @param props.message - What is about to be removed, in the reader's own words.
 * @param props.onConfirm - Removes it.
 * @param props.onCancel - Leaves it alone.
 * @param props.isDeleting - Whether the removal is in flight.
 */
export function IntegrationDeleteConfirm({
  message,
  onConfirm,
  onCancel,
  isDeleting,
}: Readonly<IntegrationDeleteConfirmProps>) {
  return (
    <div className="flex flex-col gap-1.75">
      <AkTypography data-test-integration-delete-confirm>{message}</AkTypography>

      <div className="flex gap-2.5 pt-5.25">
        <AkButton
          loading={isDeleting}
          disabled={isDeleting}
          onClick={onConfirm}
          data-test-integration-delete-confirm-button
        >
          {akMT('yesDelete')}
        </AkButton>

        <AkButton
          variant="outlined"
          disabled={isDeleting}
          onClick={onCancel}
          data-test-integration-delete-cancel-button
        >
          {akMT('cancel')}
        </AkButton>
      </div>
    </div>
  );
}
