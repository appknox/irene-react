import { useRef, type FocusEvent } from 'react';
import type { DraftStep } from '../utils/scenario-draft';

/**
 * Lets a masked value be replaced without the reader having to retype it.
 *
 * A masked step is held by the server, not by this screen, so the field cannot
 * show what it holds. Focusing it empties the field and drops the mask, which
 * is what lets a new value be typed. Leaving it untouched puts the old value
 * and its mask back, so looking at a step is not the same as changing it.
 *
 * @param step - The step whose value is being edited.
 * @param onChange - Saves a change to the step.
 * @returns The focus and blur handlers to put on the field.
 */
export function useSecureValue(step: DraftStep, onChange: (change: Partial<DraftStep>) => void) {
  const valueBeforeEdit = useRef<string | null>(null);

  const onFocus = () => {
    if (!step.isSecure) {
      return;
    }

    valueBeforeEdit.current = step.value;

    onChange({ value: '', isSecure: false });
  };

  const onBlur = (event: FocusEvent<HTMLInputElement>) => {
    if (valueBeforeEdit.current === null) {
      return;
    }

    if (event.target.value === '') {
      onChange({ value: valueBeforeEdit.current, isSecure: true });
    }

    valueBeforeEdit.current = null;
  };

  return { onFocus, onBlur };
}
