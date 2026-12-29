import { describe, expect, it } from 'vitest';

import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { ENUMS } from '@irene/enums';
import type { ApiScenarioStepMetadata } from '@irene/api/services/dast-automation';

import {
  OTP_AUTHENTICATOR_KEY,
  OTP_OTHER_APP,
  otpChoiceOf,
  otpNoteChange,
  otpSourceChange,
} from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/utils/otp-choice';

import {
  ANDROID_OTP_APPS,
  IOS_OTP_APPS,
  otpAppsForPlatform,
} from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/utils/step-actions';

import type { DraftStep } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/utils/scenario-draft';

/** One Fetch OTP step as the screen holds it. */
const otpStep = (overrides: Partial<DraftStep> = {}): DraftStep => ({
  key: 'step-1',
  id: 1,
  roleKey: null,
  order: 1,
  action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
  identifier: 'Verification code',
  value: '',
  isSecure: false,
  metadata: {} as ApiScenarioStepMetadata,
  ...overrides,
});

describe('otpAppsForPlatform', () => {
  it('offers the iOS apps to an iOS project', () => {
    expect(otpAppsForPlatform(ENUMS.PLATFORM.IOS)).toStrictEqual(IOS_OTP_APPS);
  });

  it('offers the Android apps to an Android project', () => {
    expect(otpAppsForPlatform(ENUMS.PLATFORM.ANDROID)).toStrictEqual(ANDROID_OTP_APPS);
  });

  it('offers both, each named by its platform, where the platform is not known', () => {
    const both = otpAppsForPlatform(null);

    expect(both).toHaveLength(IOS_OTP_APPS.length + ANDROID_OTP_APPS.length);
  });
});

describe('otpChoiceOf', () => {
  it('reads an authenticator key back as the key source', () => {
    const choice = otpChoiceOf(
      otpStep({ metadata: { source: 'authenticator_key' } as ApiScenarioStepMetadata }),
      ENUMS.PLATFORM.IOS
    );

    expect(choice.chosen).toBe(OTP_AUTHENTICATOR_KEY);
    expect(choice.isFromKey).toBe(true);
    expect(choice.isKnownApp).toBe(false);
  });

  it('reads one of the apps on offer back as that app', () => {
    const app = IOS_OTP_APPS[0] as (typeof IOS_OTP_APPS)[number];

    const choice = otpChoiceOf(otpStep({ value: app.value }), ENUMS.PLATFORM.IOS);

    expect(choice.chosen).toBe(app.value);
    expect(choice.isKnownApp).toBe(true);
    expect(choice.isCustomApp).toBe(false);
  });

  it('reads anything else back as an app the reader names themselves', () => {
    const choice = otpChoiceOf(otpStep({ value: 'com.example.authenticator' }), ENUMS.PLATFORM.IOS);

    expect(choice.chosen).toBe(OTP_OTHER_APP);
    expect(choice.isCustomApp).toBe(true);
  });

  it('says that choice is still the one picked while its bundle id is unwritten', () => {
    expect(otpChoiceOf(otpStep(), ENUMS.PLATFORM.IOS, true).chosen).toBe(OTP_OTHER_APP);
    expect(otpChoiceOf(otpStep(), ENUMS.PLATFORM.IOS).chosen).toBe('');
  });

  it('reads the instructions stored beside the source, and nothing where they are not text', () => {
    const noted = otpStep({
      metadata: { source: 'app', note: 'Open the app' } as ApiScenarioStepMetadata,
    });

    expect(otpChoiceOf(noted, ENUMS.PLATFORM.IOS).note).toBe('Open the app');
    expect(otpChoiceOf(otpStep(), ENUMS.PLATFORM.IOS).note).toBe('');
  });
});

describe('otpSourceChange', () => {
  const noted = otpStep({
    value: 'com.example.authenticator',
    metadata: { source: 'app', note: 'Open the app' } as ApiScenarioStepMetadata,
  });

  it('masks the value and clears it when the code comes from a key', () => {
    expect(otpSourceChange(noted, OTP_AUTHENTICATOR_KEY)).toStrictEqual({
      metadata: { source: 'authenticator_key' },
      value: '',
      isSecure: true,
    });
  });

  it('clears the value for an app the reader names themselves', () => {
    expect(otpSourceChange(noted, OTP_OTHER_APP)).toStrictEqual({
      metadata: { source: 'app' },
      value: '',
      isSecure: false,
    });
  });

  it('holds the chosen app as the value for one of the apps on offer', () => {
    const app = IOS_OTP_APPS[0] as (typeof IOS_OTP_APPS)[number];

    expect(otpSourceChange(noted, app.value)).toStrictEqual({
      metadata: { source: 'app' },
      value: app.value,
      isSecure: false,
    });
  });
});

describe('otpNoteChange', () => {
  it('stores what was typed beside the source', () => {
    expect(
      otpNoteChange(
        otpStep({ metadata: { source: 'app' } as ApiScenarioStepMetadata }),
        'Tap allow'
      )
    ).toStrictEqual({
      metadata: { source: 'app', note: 'Tap allow' },
    });
  });

  it('drops the instructions entirely where nothing is left', () => {
    const noted = otpStep({
      metadata: { source: 'app', note: 'Tap allow' } as ApiScenarioStepMetadata,
    });

    expect(otpNoteChange(noted, '')).toStrictEqual({ metadata: { source: 'app' } });
  });
});
