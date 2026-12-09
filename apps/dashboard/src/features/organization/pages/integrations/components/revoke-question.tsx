import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface RevokeQuestionProps {
  question: string;
  isRevoking: boolean;
  confirmLabel?: string;
  className?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * The question asked inside the panel before a connection is revoked.
 *
 * It replaces the panel's own controls rather than opening over them, as irene
 * asks it, so the answer is given where the connection is, in a card set off
 * from the choices above it.
 *
 * @param props.question - What is being asked.
 * @param props.isRevoking - Marks the confirming control busy.
 * @param props.confirmLabel - What the confirming control reads.
 * @param props.className - Classes for the card.
 * @param props.onConfirm - Called to go ahead.
 * @param props.onCancel - Called to leave the connection as it is.
 */
export function RevokeQuestion({
  question,
  isRevoking,
  confirmLabel,
  className,
  onConfirm,
  onCancel,
}: Readonly<RevokeQuestionProps>) {
  return (
    <div
      className={cn(
        'mx-5.25 mt-3.5 flex w-100 flex-col gap-3.5 rounded-xs border border-border p-4.5',
        className
      )}
    >
      <AkTypography data-test-integration-revoke-question>{question}</AkTypography>

      <div className="flex gap-2.75">
        <AkButton loading={isRevoking} onClick={onConfirm} data-test-integration-revoke-confirm>
          {confirmLabel ?? akMT('yesDisconnect')}
        </AkButton>

        <AkButton
          variant="outlined"
          color="neutral"
          onClick={onCancel}
          data-test-integration-revoke-cancel
        >
          {akMT('cancel')}
        </AkButton>
      </div>
    </div>
  );
}
