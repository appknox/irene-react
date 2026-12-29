import { describe, expect, it } from 'vitest';

import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { akMT } from '@irene/translations/intl';
import type { ApiScenarioStepMetadata } from '@irene/api/services/dast-automation';

import { validateStep } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/utils/step-validation';
import type { DraftStep } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2/utils/scenario-draft';

/** The mask a secure value is read back as, which stands in for a value nobody can read. */
const SECURE_MASK = '************';

/** One step as the screen holds it, narrowed to what a validator reads. */
const step = (overrides: Partial<DraftStep> = {}): DraftStep => ({
  key: 'step-1',
  id: 1,
  roleKey: null,
  order: 1,
  action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
  identifier: 'email_id',
  value: 'someone@appknox.com',
  isSecure: false,
  metadata: {} as ApiScenarioStepMetadata,
  ...overrides,
});

describe('the name a step acts on', () => {
  it('passes a step that names what it acts on', () => {
    expect(validateStep(step())).toBeNull();
  });

  it('refuses a name of nothing but spaces', () => {
    expect(validateStep(step({ identifier: '   ' }))?.identifier).toBe(
      akMT('dastAutomation.validation.identifierRequired')
    );
  });

  it('refuses a name past 64 characters', () => {
    expect(validateStep(step({ identifier: 'a'.repeat(65) }))?.identifier).toBe(
      akMT('dastAutomation.validation.identifierTooLong')
    );
  });

  it('asks for no name on a Fetch OTP step, which acts on no field', () => {
    const fetched = step({
      action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
      identifier: '',
      value: 'com.appknox.example',
      metadata: { source: 'app' } as ApiScenarioStepMetadata,
    });

    expect(validateStep(fetched)?.identifier).toBeUndefined();
  });
});

describe('the value a step carries', () => {
  it('refuses typed text past 512 characters', () => {
    expect(validateStep(step({ value: 'a'.repeat(513) }))?.value).toBe(
      akMT('dastAutomation.validation.enterTextTooLong')
    );
  });

  it('measures a masked secure value as the mask, not as the value behind it', () => {
    expect(validateStep(step({ isSecure: true, value: SECURE_MASK }))).toBeNull();
  });

  it('refuses typed text that is missing', () => {
    expect(validateStep(step({ value: '' }))?.value).toBe(
      akMT('dastAutomation.validation.valueRequired')
    );
  });

  it('refuses a selection past 32 characters', () => {
    const selected = step({ action: SCENARIO_STEP_ACTIONS.SELECT, value: 'a'.repeat(33) });

    expect(validateStep(selected)?.value).toBe(akMT('dastAutomation.validation.selectTooLong'));
    expect(validateStep(step({ action: SCENARIO_STEP_ACTIONS.SELECT, value: 'Mr' }))).toBeNull();
  });

  it('reports both the name and the value where each is wrong', () => {
    expect(validateStep(step({ identifier: '', value: '' }))).toStrictEqual({
      identifier: akMT('dastAutomation.validation.identifierRequired'),
      value: akMT('dastAutomation.validation.valueRequired'),
    });
  });

  it('leaves a tap without a count alone, and counts one outside 1 to 20 as wrong', () => {
    const tap = (value: string) => step({ action: SCENARIO_STEP_ACTIONS.TAP, value });

    expect(validateStep(tap(''))).toBeNull();
    expect(validateStep(tap('20'))).toBeNull();
    expect(validateStep(tap('21'))?.value).toBe(akMT('dastAutomation.validation.tapValueRange'));
    expect(validateStep(tap('1.5'))?.value).toBe(akMT('dastAutomation.validation.tapValueRange'));
  });

  it('holds a long press to 300000 milliseconds', () => {
    const press = (value: string) => step({ action: SCENARIO_STEP_ACTIONS.LONG_PRESS, value });

    expect(validateStep(press('300000'))).toBeNull();

    expect(validateStep(press('300001'))?.value).toBe(
      akMT('dastAutomation.validation.longPressValueRange')
    );
  });

  it('holds a wait to 60 seconds and asks for one', () => {
    const wait = (value: string) => step({ action: SCENARIO_STEP_ACTIONS.WAIT, value });

    expect(validateStep(wait('60'))).toBeNull();
    expect(validateStep(wait('61'))?.value).toBe(akMT('dastAutomation.validation.waitValueRange'));
    expect(validateStep(wait(''))?.value).toBe(akMT('dastAutomation.validation.valueRequired'));
  });

  it('takes only true or false for a check, whatever the case', () => {
    const check = (value: string) => step({ action: SCENARIO_STEP_ACTIONS.CHECK, value });

    expect(validateStep(check('TRUE'))).toBeNull();
    expect(validateStep(check(''))).toBeNull();

    expect(validateStep(check('yes'))?.value).toBe(
      akMT('dastAutomation.validation.checkValueInvalid')
    );
  });

  it('takes only the four directions for a swipe', () => {
    const swipe = (value: string) => step({ action: SCENARIO_STEP_ACTIONS.SWIPE, value });

    expect(validateStep(swipe('Left'))).toBeNull();

    expect(validateStep(swipe('sideways'))?.value).toBe(
      akMT('dastAutomation.validation.swipeValueInvalid')
    );

    expect(validateStep(swipe(''))?.value).toBe(akMT('dastAutomation.validation.valueRequired'));
  });

  it('checks nothing on an action that carries no value of its own', () => {
    expect(validateStep(step({ action: SCENARIO_STEP_ACTIONS.DRAG, value: '' }))).toBeNull();
  });
});

describe('where a one-time code is read from', () => {
  const fromApp = (value: string, note?: string) =>
    step({
      action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
      identifier: '',
      value,
      metadata: { source: 'app', note } as ApiScenarioStepMetadata,
    });

  const fromKey = (value: string, isSecure = false) =>
    step({
      action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
      identifier: '',
      value,
      isSecure,
      metadata: { source: 'authenticator_key' } as ApiScenarioStepMetadata,
    });

  it('takes a bundle or package id', () => {
    expect(validateStep(fromApp('com.example.authenticator'))).toBeNull();
  });

  it('refuses an id that is not a bundle id, and one past 255 characters', () => {
    expect(validateStep(fromApp('authenticator'))?.value).toBe(
      akMT('dastAutomation.validation.otpAppIdInvalid')
    );

    expect(validateStep(fromApp(`com.${'a'.repeat(260)}`))?.value).toBe(
      akMT('dastAutomation.validation.otpAppIdInvalid')
    );
  });

  it('refuses an app the agent must never open', () => {
    expect(validateStep(fromApp('com.apple.Preferences'))?.value).toBe(
      akMT('dastAutomation.validation.otpAppBlocked')
    );

    expect(validateStep(fromApp('com.appknox.anything'))?.value).toBe(
      akMT('dastAutomation.validation.otpAppBlocked')
    );
  });

  it('asks for an app to read the code from', () => {
    expect(validateStep(fromApp(''))?.value).toBe(akMT('dastAutomation.validation.valueRequired'));
  });

  it('refuses instructions past 1024 characters', () => {
    expect(validateStep(fromApp('com.example.authenticator', 'a'.repeat(1025)))?.value).toBe(
      akMT('dastAutomation.validation.otpNoteTooLong')
    );
  });

  it('takes a base32 setup key, however it is spaced or cased', () => {
    expect(validateStep(fromKey('jbsw y3dp ehpk 3pxp'))).toBeNull();
    expect(validateStep(fromKey('JBSWY3DPEHPK3PXP===='))).toBeNull();
  });

  it('takes the key out of an otpauth link', () => {
    expect(validateStep(fromKey('otpauth://totp/Appknox?secret=JBSWY3DPEHPK3PXP'))).toBeNull();
  });

  it('refuses an otpauth link that is not a TOTP one', () => {
    expect(validateStep(fromKey('otpauth://hotp/Appknox?secret=JBSWY3DPEHPK3PXP'))?.value).toBe(
      akMT('dastAutomation.validation.authenticatorKeyInvalid')
    );
  });

  it('refuses a key that is too short or not base32', () => {
    expect(validateStep(fromKey('JBSWY3DP'))?.value).toBe(
      akMT('dastAutomation.validation.authenticatorKeyInvalid')
    );

    expect(validateStep(fromKey('jbswy3dp-ehpk-3px!'))?.value).toBe(
      akMT('dastAutomation.validation.authenticatorKeyInvalid')
    );
  });

  it('leaves a masked key alone, since the key behind it cannot be read', () => {
    expect(validateStep(fromKey(SECURE_MASK, true))).toBeNull();
  });

  it('refuses an otpauth link that carries no key', () => {
    expect(validateStep(fromKey('otpauth://totp/Appknox'))?.value).toBe(
      akMT('dastAutomation.validation.authenticatorKeyInvalid')
    );
  });
});
