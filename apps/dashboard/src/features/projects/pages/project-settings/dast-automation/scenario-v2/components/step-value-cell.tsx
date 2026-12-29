import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';

import { useSecureValue } from '../hooks/use-secure-value';
import { CHECK_OPTIONS, DIRECTION_OPTIONS, type StepActionConfig } from '../utils/step-actions';
import { InputError } from './input-error';
import type { DraftStep } from '../utils/scenario-draft';

interface StepValueCellProps {
  step: DraftStep;
  config: StepActionConfig | undefined;
  error: string;
  disabled?: boolean;
  onChange: (change: Partial<DraftStep>) => void;
}

/**
 * What a step is given, drawn as the control its action asks for.
 *
 * A masked value is cleared on focus and put back untouched when the field is
 * left empty, so a reader never has to retype a secret to edit the step beside
 * it. The Fetch OTP value is drawn by its own component.
 *
 * @param props.step - The step being edited.
 * @param props.config - The settings of the step's action.
 * @param props.error - What is wrong with the value, already translated.
 * @param props.disabled - Whether the row may be edited.
 * @param props.onChange - Saves a change to the step.
 */
export function StepValueCell({
  step,
  config,
  error,
  disabled,
  onChange,
}: Readonly<StepValueCellProps>) {
  const placeholder = config?.valuePlaceholder ?? 'dastAutomation.stepPlaceholders.enterValue';
  const kind = config?.valueKind;
  const unitOptions = config?.unitOptions ?? [];

  const [pickedUnit, setPickedUnit] = useState('');
  const secure = useSecureValue(step, onChange);

  // The unit is not part of the step, so a unit the new action does not offer falls back to its first.
  const unit = unitOptions.find((option) => option === pickedUnit) ?? unitOptions[0];

  if (kind === 'boolean' || kind === 'direction') {
    const options = kind === 'boolean' ? CHECK_OPTIONS : DIRECTION_OPTIONS;

    return (
      <InputError message={error}>
        <AkSelect
          value={step.value}
          disabled={disabled}
          onValueChange={(value) => onChange({ value })}
        >
          <AkSelectTrigger
            size="sm"
            className="w-full data-[size=sm]:h-7.5"
            data-test-scenario-v2-step-value
          >
            <AkSelectValue placeholder={akMT(placeholder)} />
          </AkSelectTrigger>

          <AkSelectContent>
            {options.map((option) => (
              <AkSelectItem key={option.value} value={option.value}>
                {akMT(option.label)}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>
      </InputError>
    );
  }

  if (kind === 'duration') {
    return (
      <div className="flex w-full items-center gap-1.75">
        <InputError message={error}>
          <AkInput
            type="number"
            min={1}
            value={step.value}
            placeholder={akMT(placeholder)}
            disabled={disabled}
            hasError={error !== ''}
            aria-label={akMT(placeholder)}
            onChange={(event) => onChange({ value: event.target.value })}
            data-test-scenario-v2-step-value
          />
        </InputError>

        {unit !== undefined && (
          <AkSelect value={unit} disabled={disabled} onValueChange={setPickedUnit}>
            <AkSelectTrigger
              size="sm"
              className="
                w-40 shrink-0 border-divider
                data-[size=sm]:h-7.5
                group-hover:bg-background
              "
              data-test-scenario-v2-step-unit
            >
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent>
              {unitOptions.map((option) => (
                <AkSelectItem key={option} value={option}>
                  {akMT(option)}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        )}
      </div>
    );
  }

  const isNumber = kind === 'count';

  return (
    <InputError message={error}>
      <AkInput
        type={isNumber ? 'number' : 'text'}
        min={isNumber ? 1 : undefined}
        max={isNumber ? 20 : undefined}
        value={step.value}
        placeholder={akMT(placeholder)}
        disabled={disabled}
        hasError={error !== ''}
        aria-label={akMT(placeholder)}
        onChange={(event) => onChange({ value: event.target.value })}
        onFocus={secure.onFocus}
        onBlur={secure.onBlur}
        data-test-scenario-v2-step-value
      />
    </InputError>
  );
}
