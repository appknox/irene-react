import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { akMT } from '@irene/translations/intl';

import type { DraftStep } from './scenario-draft';

/** What is wrong with one step, by field. */
export interface StepValidationError {
  identifier?: string;
  value?: string;
}

/** What one validator is given: the typed value, trimmed and whole, and its step. */
interface ValueContext {
  raw: string;
  trimmed: string;
  step: DraftStep;
}

/** Returns what is wrong with the value, or nothing when it is good. */
type ValueValidator = (ctx: ValueContext) => string | null;

const IDENTIFIER_MAX_LENGTH = 64;
const SECURE_MASK = '************';
const SWIPE_DIRECTIONS = ['up', 'down', 'left', 'right'];
const CHECK_VALUES = ['true', 'false'];

const ENTER_TEXT_MAX_LENGTH = 512;
const SELECT_MAX_LENGTH = 32;

/** What is said about each thing that can be wrong with a step. */
const validationMessages = () => ({
  identifierRequired: akMT('dastAutomation.validation.identifierRequired'),
  identifierTooLong: akMT('dastAutomation.validation.identifierTooLong'),
  valueRequired: akMT('dastAutomation.validation.valueRequired'),
  tapValueRange: akMT('dastAutomation.validation.tapValueRange'),
  longPressValueRange: akMT('dastAutomation.validation.longPressValueRange'),
  enterTextTooLong: akMT('dastAutomation.validation.enterTextTooLong'),
  selectTooLong: akMT('dastAutomation.validation.selectTooLong'),
  checkValueInvalid: akMT('dastAutomation.validation.checkValueInvalid'),
  swipeValueInvalid: akMT('dastAutomation.validation.swipeValueInvalid'),
  waitValueRange: akMT('dastAutomation.validation.waitValueRange'),
  authenticatorKeyInvalid: akMT('dastAutomation.validation.authenticatorKeyInvalid'),
  otpAppIdInvalid: akMT('dastAutomation.validation.otpAppIdInvalid'),
  otpAppBlocked: akMT('dastAutomation.validation.otpAppBlocked'),
  otpNoteTooLong: akMT('dastAutomation.validation.otpNoteTooLong'),
});

const OTP_APP_ID = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+$/;
const OTP_APP_ID_MAX_LENGTH = 255;
const OTP_NOTE_MAX_LENGTH = 1024;
const BASE32_KEY = /^[A-Z2-7]+$/;
const TOTP_MIN_KEY_CHARS = 16;

// Apps the agent must never open. The same list is kept in phoenix and mycroft.
const OTP_APP_DENIED_IDS = new Set([
  'com.apple.Preferences',
  'com.apple.AppStore',
  'com.apple.TestFlight',
  'com.apple.mobilephone',
  'com.apple.facetime',
  'com.apple.Passbook',
  'com.apple.shortcuts',
  'com.apple.Bridge',
  'com.apple.findmy',
  'com.apple.Health',
  'com.apple.mobileslideshow',
  'com.apple.camera',
  'com.apple.DocumentsApp',
  'com.apple.springboard',
  'org.coolstar.SileoStore',
  'com.saurik.Cydia',
  'xyz.willy.Zebra',
  'com.tigisoftware.Filza',
  'com.opa334.TrollStore',
  'com.android.settings',
  'com.android.vending',
  'com.android.dialer',
  'com.google.android.dialer',
  'com.samsung.android.dialer',
  'com.android.packageinstaller',
  'com.google.android.packageinstaller',
  'com.google.android.apps.walletnfcrel',
  'com.samsung.android.spay',
  'com.google.android.apps.photos',
  'com.android.camera',
  'com.android.documentsui',
  'com.google.android.documentsui',
  'com.topjohnwu.magisk',
]);

const OTP_APP_DENIED_PREFIXES = ['com.appknox.'];

/** Drops the trailing `=` a base32 key is padded out with. */
function trimPadding(key: string) {
  let end = key.length;

  while (end > 0 && key[end - 1] === '=') {
    end -= 1;
  }

  return key.slice(0, end);
}

const required: ValueValidator = ({ trimmed }) =>
  trimmed ? null : validationMessages().valueRequired;

const maxLength =
  (max: number, message: string): ValueValidator =>
  ({ raw }) =>
    raw.length > max ? message : null;

// The mask stands in for a value nobody can read back, so its length is not the value's.
const maxLengthAllowingSecureMask =
  (max: number, message: string): ValueValidator =>
  ({ raw, step }) => {
    const isMaskedSecure = step.isSecure && raw === SECURE_MASK;

    return !isMaskedSecure && raw.length > max ? message : null;
  };

const integerInRange =
  (min: number, max: number, message: string): ValueValidator =>
  ({ trimmed }) => {
    const n = Number(trimmed);

    return !Number.isInteger(n) || n < min || n > max ? message : null;
  };

const oneOf =
  (allowed: string[], message: string): ValueValidator =>
  ({ trimmed }) =>
    allowed.includes(trimmed.toLowerCase()) ? null : message;

/** An authenticator setup key in base32, or an `otpauth://totp/` link holding one. */
const authenticatorKey: ValueValidator = ({ raw, trimmed, step }) => {
  if (step.isSecure && raw === SECURE_MASK) {
    return null;
  }

  let key = trimmed;

  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    if (!trimmed.toLowerCase().startsWith('otpauth://totp/')) {
      return validationMessages().authenticatorKeyInvalid;
    }

    key = new URLSearchParams(trimmed.split('?')[1] ?? '').get('secret') ?? '';
  }

  // The padding is taken off first, so the key itself is what is checked and measured.
  const cleaned = trimPadding(key.replace(/[\s-]/g, '').toUpperCase());

  return BASE32_KEY.test(cleaned) && cleaned.length >= TOTP_MIN_KEY_CHARS
    ? null
    : validationMessages().authenticatorKeyInvalid;
};

/** The bundle or package id of the app the code is read from. */
const otpAppId: ValueValidator = ({ trimmed }) => {
  if (trimmed.length > OTP_APP_ID_MAX_LENGTH || !OTP_APP_ID.test(trimmed)) {
    return validationMessages().otpAppIdInvalid;
  }

  const isDenied =
    OTP_APP_DENIED_IDS.has(trimmed) ||
    OTP_APP_DENIED_PREFIXES.some((prefix) => trimmed.startsWith(prefix));

  return isDenied ? validationMessages().otpAppBlocked : null;
};

/** The instructions the agent is given, which are kept in `metadata.note`. */
const otpNote: ValueValidator = ({ step }) => {
  const note = step.metadata?.note;

  return typeof note === 'string' && note.length > OTP_NOTE_MAX_LENGTH
    ? validationMessages().otpNoteTooLong
    : null;
};

const whenPresent =
  (validator: ValueValidator): ValueValidator =>
  (ctx) =>
    ctx.trimmed ? validator(ctx) : null;

const all =
  (...validators: ValueValidator[]): ValueValidator =>
  (ctx) => {
    for (const validate of validators) {
      const err = validate(ctx);

      if (err) {
        return err;
      }
    }

    return null;
  };

const fetchOtpFromApp = all(required, otpAppId, otpNote);
const fetchOtpFromKey = all(required, authenticatorKey);

/** What a Fetch OTP step's value is checked against turns on where the code comes from. */
const fetchOtp: ValueValidator = (ctx) =>
  ctx.step.metadata?.source === 'authenticator_key' ? fetchOtpFromKey(ctx) : fetchOtpFromApp(ctx);

const VALUE_VALIDATORS: Record<number, ValueValidator> = {
  [SCENARIO_STEP_ACTIONS.SELECT]: all(
    required,
    maxLength(SELECT_MAX_LENGTH, validationMessages().selectTooLong)
  ),
  [SCENARIO_STEP_ACTIONS.CHECK]: whenPresent(
    oneOf(CHECK_VALUES, validationMessages().checkValueInvalid)
  ),
  [SCENARIO_STEP_ACTIONS.SWIPE]: all(
    required,
    oneOf(SWIPE_DIRECTIONS, validationMessages().swipeValueInvalid)
  ),
  [SCENARIO_STEP_ACTIONS.FETCH_OTP]: fetchOtp,
  [SCENARIO_STEP_ACTIONS.WAIT]: all(
    required,
    integerInRange(1, 60, validationMessages().waitValueRange)
  ),
  [SCENARIO_STEP_ACTIONS.TAP]: whenPresent(
    integerInRange(1, 20, validationMessages().tapValueRange)
  ),

  [SCENARIO_STEP_ACTIONS.LONG_PRESS]: whenPresent(
    integerInRange(1, 300_000, validationMessages().longPressValueRange)
  ),

  [SCENARIO_STEP_ACTIONS.ENTER_TEXT]: all(
    required,
    maxLengthAllowingSecureMask(ENTER_TEXT_MAX_LENGTH, validationMessages().enterTextTooLong)
  ),
};

function validateIdentifier(identifier: string) {
  const trimmed = identifier.trim();

  if (!trimmed) {
    return validationMessages().identifierRequired;
  }

  if (trimmed.length > IDENTIFIER_MAX_LENGTH) {
    return validationMessages().identifierTooLong;
  }

  return null;
}

/**
 * Checks one step.
 *
 * A Fetch OTP step has no name to type, so only its value is checked.
 *
 * @param step - The step to check.
 * @returns What is wrong with it, or nothing when it is good.
 */
export function validateStep(step: DraftStep) {
  const errors: StepValidationError = {};

  const identifierError =
    step.action === SCENARIO_STEP_ACTIONS.FETCH_OTP
      ? null
      : validateIdentifier(step.identifier ?? '');

  if (identifierError) {
    errors.identifier = identifierError;
  }

  const raw = step.value ?? '';
  const validator = VALUE_VALIDATORS[step.action];

  if (validator) {
    const valueError = validator({ raw, trimmed: raw.trim(), step });

    if (valueError) {
      errors.value = valueError;
    }
  }

  return errors.identifier || errors.value ? errors : null;
}
