import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { ENUMS, ENUMS_DISPLAY } from '@irene/enums';
import type { ApiScenarioStepMetadata } from '@irene/api/services/dast-automation';
import type { MessageId, PlainMessageId } from '@irene/translations/messages';
import type { IconName } from '@irene/ui/icons/sets';

/** What the value of a step means, which decides the control it is typed in. */
export type StepValueKind =
  'count' | 'text' | 'secure-text' | 'boolean' | 'duration' | 'direction' | 'otp';

/** One action a step can be, and how its value is asked for. */
export interface StepActionConfig {
  action: number;
  label: MessageId;
  icon: IconName;
  valueKind: StepValueKind;
  valuePlaceholder: PlainMessageId;
  unitOptions?: PlainMessageId[];
  defaultValue?: string;
  defaultMetadata?: ApiScenarioStepMetadata;
}

/** One app a one-time code is read from. The label is a brand name. */
export interface OtpAppOption {
  label: string;
  value: string;
}

/** The actions a step can be, in the order they are offered. */
export const STEP_ACTION_CONFIGS: StepActionConfig[] = [
  {
    action: SCENARIO_STEP_ACTIONS.TAP,
    label: 'dastAutomation.stepActions.tap',
    icon: 'material-symbols:touch-app',
    valueKind: 'count',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.count',
    defaultValue: '1',
  },
  {
    action: SCENARIO_STEP_ACTIONS.SELECT,
    label: 'dastAutomation.stepActions.select',
    icon: 'material-symbols:arrow-selector-tool',
    valueKind: 'text',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.text',
  },
  {
    action: SCENARIO_STEP_ACTIONS.ENTER_TEXT,
    label: 'dastAutomation.stepActions.enterInput',
    icon: 'material-symbols:format-size',
    valueKind: 'secure-text',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.text',
  },
  {
    action: SCENARIO_STEP_ACTIONS.CHECK,
    label: 'dastAutomation.stepActions.check',
    icon: 'material-symbols:verified',
    valueKind: 'boolean',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.select',
    defaultValue: 'true',
  },
  {
    action: SCENARIO_STEP_ACTIONS.WAIT,
    label: 'dastAutomation.stepActions.wait',
    icon: 'material-symbols:hourglass-pause',
    valueKind: 'duration',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.count',
    unitOptions: ['dastAutomation.units.seconds'],
    defaultValue: '1',
  },
  {
    action: SCENARIO_STEP_ACTIONS.LONG_PRESS,
    label: 'dastAutomation.stepActions.longPress',
    icon: 'material-symbols:touch-long',
    valueKind: 'duration',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.count',
    unitOptions: ['dastAutomation.units.milliseconds'],
    defaultValue: '1000',
  },
  {
    action: SCENARIO_STEP_ACTIONS.SWIPE,
    label: 'dastAutomation.stepActions.swipe',
    icon: 'material-symbols:swipe',
    valueKind: 'direction',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.select',
    defaultValue: 'up',
  },
  {
    action: SCENARIO_STEP_ACTIONS.FETCH_OTP,
    label: 'dastAutomation.stepActions.fetchOtp',
    icon: 'material-symbols:key',
    valueKind: 'otp',
    valuePlaceholder: 'dastAutomation.stepPlaceholders.codeFrom',
    defaultMetadata: { source: 'app' },
  },
];

/** The directions a swipe can take. */
export const DIRECTION_OPTIONS: { label: MessageId; value: string }[] = [
  { label: 'dastAutomation.directions.up', value: 'up' },
  { label: 'dastAutomation.directions.down', value: 'down' },
  { label: 'dastAutomation.directions.left', value: 'left' },
  { label: 'dastAutomation.directions.right', value: 'right' },
];

/** What a checkbox is left as. */
export const CHECK_OPTIONS: { label: MessageId; value: string }[] = [
  { label: 'dastAutomation.checkOptions.checked', value: 'true' },
  { label: 'dastAutomation.checkOptions.unchecked', value: 'false' },
];

/** What a Fetch OTP step is named when the name is worked out for it. */
export const OTP_IDENTIFIER_BASE = 'Verification code';

const OTP_IDENTIFIER_PATTERN = /^Verification code( \d+)?$/;

/** The apps an iOS device reads a one-time code from. */
export const IOS_OTP_APPS: OtpAppOption[] = [
  { label: 'Messages', value: 'com.apple.MobileSMS' },
  { label: 'Mail', value: 'com.apple.mobilemail' },
  { label: 'Gmail', value: 'com.google.Gmail' },
  { label: 'Outlook', value: 'com.microsoft.Office.Outlook' },
];

/** The apps an Android device reads a one-time code from. */
export const ANDROID_OTP_APPS: OtpAppOption[] = [
  { label: 'Messages', value: 'com.google.android.apps.messaging' },
  { label: 'Samsung Messages', value: 'com.samsung.android.messaging' },
  { label: 'Gmail', value: 'com.google.android.gm' },
  { label: 'Outlook', value: 'com.microsoft.office.outlook' },
];

const withPlatformSuffix = (apps: OtpAppOption[], platform: keyof typeof ENUMS_DISPLAY.PLATFORM) =>
  apps.map((app) => ({ ...app, label: `${app.label} (${ENUMS_DISPLAY.PLATFORM[platform]})` }));

const ALL_PLATFORM_OTP_APPS: OtpAppOption[] = [
  ...withPlatformSuffix(IOS_OTP_APPS, ENUMS.PLATFORM.IOS),
  ...withPlatformSuffix(ANDROID_OTP_APPS, ENUMS.PLATFORM.ANDROID),
];

/**
 * The settings of one action.
 *
 * @param action - The action to look up.
 * @returns Its settings, or nothing when the action is one this screen does not offer.
 */
export function configForAction(action: number | null) {
  return STEP_ACTION_CONFIGS.find((config) => config.action === action);
}

/**
 * The apps a one-time code could be read from on this project's platform.
 *
 * Both lists are offered, each suffixed with its platform, when the platform is
 * not known.
 *
 * @param platform - The project's platform.
 * @returns The apps on offer.
 */
export function otpAppsForPlatform(platform?: number | null): OtpAppOption[] {
  if (platform === ENUMS.PLATFORM.IOS) {
    return IOS_OTP_APPS;
  }

  if (platform === ENUMS.PLATFORM.ANDROID) {
    return ANDROID_OTP_APPS;
  }

  return ALL_PLATFORM_OTP_APPS;
}

/**
 * Whether the name is one this screen would have worked out itself.
 *
 * @param identifier - The step's name.
 * @returns Whether it was generated rather than typed.
 */
export function isAutoOtpIdentifier(identifier?: string | null) {
  return OTP_IDENTIFIER_PATTERN.test(identifier ?? '');
}

/**
 * The first of "Verification code", "Verification code 2", … that is free.
 *
 * @param taken - The names the other Fetch OTP steps already carry.
 * @returns The name to give this one.
 */
export function otpIdentifierFor(taken: string[]) {
  const used = new Set(taken);

  let identifier = OTP_IDENTIFIER_BASE;
  let n = 2;

  while (used.has(identifier)) {
    identifier = `${OTP_IDENTIFIER_BASE} ${n}`;
    n += 1;
  }

  return identifier;
}
