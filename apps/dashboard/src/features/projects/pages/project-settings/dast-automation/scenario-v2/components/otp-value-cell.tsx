import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';

import { useSecureValue } from '../hooks/use-secure-value';
import { otpChoiceOf, otpNoteChange } from '../utils/otp-choice';
import { InputError } from './input-error';
import type { DraftStep } from '../utils/scenario-draft';

interface OtpValueCellProps {
  step: DraftStep;
  platform: number | null | undefined;
  error: string;
  picksOtherApp: boolean;
  disabled?: boolean;
  onChange: (change: Partial<DraftStep>) => void;
}

/**
 * Whatever the chosen one-time-code source needs typed.
 *
 * A known app needs nothing but optional instructions; an app the reader names
 * themselves needs its bundle id; an authenticator needs its setup key, which
 * is masked as it is typed.
 *
 * @param props.step - The step being edited.
 * @param props.platform - The project's platform, which decides the apps on offer.
 * @param props.error - What is wrong with the value, already translated.
 * @param props.picksOtherApp - Whether the reader picked an app they name themselves.
 * @param props.disabled - Whether the row may be edited.
 * @param props.onChange - Saves a change to the step.
 */
export function OtpValueCell({
  step,
  platform,
  error,
  picksOtherApp,
  disabled,
  onChange,
}: Readonly<OtpValueCellProps>) {
  const { isFromKey, isCustomApp, isKnownApp, note } = otpChoiceOf(step, platform, picksOtherApp);
  const secure = useSecureValue(step, onChange);

  if (isFromKey) {
    return (
      <InputError message={error}>
        <AkInput
          type="password"
          autoComplete="new-password"
          value={step.value}
          placeholder={akMT('dastAutomation.stepPlaceholders.authenticatorKey')}
          aria-label={akMT('dastAutomation.stepPlaceholders.authenticatorKey')}
          disabled={disabled}
          hasError={error !== ''}
          onChange={(event) => onChange({ value: event.target.value })}
          onFocus={secure.onFocus}
          onBlur={secure.onBlur}
          data-test-scenario-v2-otp-key
        />
      </InputError>
    );
  }

  if (isCustomApp) {
    return (
      <InputError message={error}>
        <AkInput
          value={step.value}
          placeholder={akMT('dastAutomation.stepPlaceholders.otpAppId')}
          aria-label={akMT('dastAutomation.stepPlaceholders.otpAppId')}
          disabled={disabled}
          hasError={error !== ''}
          onChange={(event) => onChange({ value: event.target.value })}
          data-test-scenario-v2-otp-app
        />
      </InputError>
    );
  }

  if (!isKnownApp) {
    return null;
  }

  return (
    <InputError message={error}>
      <AkInput
        value={note}
        placeholder={akMT('dastAutomation.stepPlaceholders.otpNote')}
        aria-label={akMT('dastAutomation.stepPlaceholders.otpNote')}
        disabled={disabled}
        hasError={error !== ''}
        onChange={(event) => onChange(otpNoteChange(step, event.target.value))}
        data-test-scenario-v2-otp-note
      />
    </InputError>
  );
}
