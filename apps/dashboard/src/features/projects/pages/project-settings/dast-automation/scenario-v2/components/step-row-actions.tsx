import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';

import type { DraftStep } from '../utils/scenario-draft';

/**
 * Says why the mask control is disabled, which is never for the same reason.
 *
 * @param step - The step the control belongs to.
 * @param isSecureText - Whether this step's value is one that can be masked at all.
 * @param isEdited - Whether the step has changes that were never saved.
 * @returns The sentence to show.
 */
function maskReason(step: DraftStep, isSecureText: boolean, isEdited: boolean) {
  if (isEdited && isSecureText) {
    return akMT('dastAutomation.stepUnsavedCannotMask');
  }

  if (isSecureText && step.isSecure) {
    return akMT('dastAutomation.cannotMaskAlreadyMasked');
  }

  if (isSecureText) {
    return akMT('dastAutomation.clickToMask');
  }

  return akMT('dastAutomation.cannotSecureNonInput');
}

interface StepRowActionsProps {
  step: DraftStep;
  isSecureText: boolean;
  isEdited: boolean;
  isMasking?: boolean;
  deleteReason: string;
  onMask: () => void;
  onDelete: () => void;
}

/**
 * The controls that mask and remove one step.
 *
 * Masking is a write of its own, so it is withheld until the step is saved and
 * has no unsaved changes.
 *
 * @param props.step - The step the controls belong to.
 * @param props.isSecureText - Whether this step's value is one that can be masked.
 * @param props.isEdited - Whether the step has changes that were never saved.
 * @param props.isMasking - Whether the mask is in flight.
 * @param props.deleteReason - Why removal is withheld; an empty string allows it.
 * @param props.onMask - Masks the step's value.
 * @param props.onDelete - Removes the step.
 */
export function StepRowActions({
  step,
  isSecureText,
  isEdited,
  isMasking,
  deleteReason,
  onMask,
  onDelete,
}: Readonly<StepRowActionsProps>) {
  const maskDisabled = isEdited || !isSecureText || step.id === null || step.isSecure;

  return (
    <div
      /*
        Faded rather than hidden, so the controls stay focusable: a row reached
        by keyboard shows them through `group-focus-within`, which an element
        taken out of the page cannot answer to.
      */
      className="
        absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1 opacity-0
        transition-opacity
        group-hover:opacity-100
        group-focus-within:opacity-100
        group-data-sample-active:opacity-100
      "
      data-test-scenario-v2-step-actions
    >
      {isMasking ? (
        <AkSpinner className="size-3" />
      ) : (
        <AkTooltip arrow side="top" title={maskReason(step, isSecureText, isEdited)}>
          <AkIconButton
            size="small"
            disabled={maskDisabled}
            aria-label={akMT('dastAutomation.clickToMask')}
            onClick={onMask}
            data-test-scenario-v2-step-mask
          >
            <AkIcon name="material-symbols:lock" size="small" />
          </AkIconButton>
        </AkTooltip>
      )}

      <AkTooltip arrow side="top" disabled={deleteReason === ''} title={deleteReason}>
        <AkIconButton
          size="small"
          disabled={deleteReason !== ''}
          aria-label={akMT('delete')}
          onClick={onDelete}
          data-test-scenario-v2-step-delete
        >
          <AkIcon name="material-symbols:delete" size="small" />
        </AkIconButton>
      </AkTooltip>
    </div>
  );
}
