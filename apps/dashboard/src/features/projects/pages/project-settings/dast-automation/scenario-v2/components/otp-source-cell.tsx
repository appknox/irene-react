import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';

import {
  OTP_AUTHENTICATOR_KEY,
  OTP_OTHER_APP,
  otpChoiceOf,
  otpSourceChange,
} from '../utils/otp-choice';

import { otpAppsForPlatform } from '../utils/step-actions';
import { InputError } from './input-error';
import type { DraftStep } from '../utils/scenario-draft';

interface OtpSourceCellProps {
  step: DraftStep;
  platform: number | null | undefined;
  error: string;
  picksOtherApp: boolean;
  disabled?: boolean;
  onChange: (change: Partial<DraftStep>) => void;
  onPicksOtherApp: (picks: boolean) => void;
}

/**
 * Where a step reads its one-time code from.
 *
 * It stands in the column that names what a step acts on, because for this one
 * action the source is what it acts on.
 *
 * @param props.step - The step being edited.
 * @param props.platform - The project's platform, which decides the apps on offer.
 * @param props.error - What is wrong with the value, already translated.
 * @param props.picksOtherApp - Whether the reader picked an app they name themselves.
 * @param props.disabled - Whether the row may be edited.
 * @param props.onChange - Saves a change to the step.
 * @param props.onPicksOtherApp - Records whether that is what was picked.
 */
export function OtpSourceCell({
  step,
  platform,
  error,
  picksOtherApp,
  disabled,
  onChange,
  onPicksOtherApp,
}: Readonly<OtpSourceCellProps>) {
  const { chosen } = otpChoiceOf(step, platform, picksOtherApp);

  return (
    <InputError message={chosen === '' ? error : ''}>
      <AkSelect
        value={chosen}
        disabled={disabled}
        onValueChange={(source) => {
          onPicksOtherApp(source === OTP_OTHER_APP);
          onChange(otpSourceChange(step, source));
        }}
      >
        <AkSelectTrigger
          size="sm"
          className="w-full data-[size=sm]:h-7.5"
          data-test-scenario-v2-otp-source
        >
          <AkSelectValue placeholder={akMT('dastAutomation.stepPlaceholders.codeFrom')} />
        </AkSelectTrigger>

        <AkSelectContent>
          {otpAppsForPlatform(platform).map((app) => (
            <AkSelectItem key={app.value} value={app.value}>
              {app.label}
            </AkSelectItem>
          ))}

          <AkSelectItem value={OTP_OTHER_APP}>{akMT('dastAutomation.otpApps.other')}</AkSelectItem>

          <AkSelectItem value={OTP_AUTHENTICATOR_KEY} className="border-t border-divider-subtle">
            {akMT('dastAutomation.otpSources.authenticatorKey')}
          </AkSelectItem>
        </AkSelectContent>
      </AkSelect>
    </InputError>
  );
}
