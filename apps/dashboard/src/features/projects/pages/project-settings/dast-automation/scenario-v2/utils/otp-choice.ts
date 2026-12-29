import type { DraftStep } from './scenario-draft';
import { otpAppsForPlatform } from './step-actions';

/** What the reader picked the code is read from: a known app, another app, or a key. */
export const OTP_OTHER_APP = 'other-app';
export const OTP_AUTHENTICATOR_KEY = 'authenticator-key';

/** One step's one-time-code setup, read back from the value and the metadata it is stored in. */
export interface OtpChoice {
  chosen: string;
  isFromKey: boolean;
  isCustomApp: boolean;
  isKnownApp: boolean;
  note: string;
}

/**
 * Reads back where a step takes its one-time code from.
 *
 * The server stores the choice across two fields rather than naming it: the
 * metadata says whether it is an authenticator, and the value carries the app
 * it is otherwise read from. A value that is not one of the apps on offer is an
 * app the reader typed themselves.
 *
 * Picking an app the reader names themselves leaves nothing in the step to tell
 * that choice from no choice at all, until its bundle id is typed, so the
 * screen says which one was picked.
 *
 * @param step - The step to read.
 * @param platform - The project's platform, which decides the apps on offer.
 * @param picksOtherApp - Whether the reader picked an app they name themselves.
 * @returns Which source is chosen, and the instructions stored beside it.
 */
export function otpChoiceOf(
  step: DraftStep,
  platform: number | null | undefined,
  picksOtherApp = false
): OtpChoice {
  const isFromKey = step.metadata?.source === 'authenticator_key';
  const knownApp = otpAppsForPlatform(platform).find((app) => app.value === step.value);
  const isCustomApp = !isFromKey && !knownApp && (picksOtherApp || step.value !== '');
  const note = typeof step.metadata?.note === 'string' ? step.metadata.note : '';
  const chosenOtherwise = isCustomApp ? OTP_OTHER_APP : (knownApp?.value ?? '');

  return {
    chosen: isFromKey ? OTP_AUTHENTICATOR_KEY : chosenOtherwise,
    isFromKey,
    isCustomApp,
    isKnownApp: !isFromKey && !isCustomApp && knownApp !== undefined,
    note,
  };
}

/**
 * Builds the change that moves a step to another one-time-code source.
 *
 * The metadata is replaced rather than edited, so the instructions written for
 * the source being left do not carry over to the one being chosen.
 *
 * @param step - The step being edited.
 * @param source - The source that was picked.
 * @returns The change to save against the step.
 */
export function otpSourceChange(step: DraftStep, source: string): Partial<DraftStep> {
  const rest = { ...step.metadata };

  delete rest.note;

  if (source === OTP_AUTHENTICATOR_KEY) {
    return { metadata: { ...rest, source: 'authenticator_key' }, value: '', isSecure: true };
  }

  return {
    metadata: { ...rest, source: 'app' },
    value: source === OTP_OTHER_APP ? '' : source,
    isSecure: false,
  };
}

/**
 * Builds the change that rewrites the instructions stored beside the source.
 *
 * @param step - The step being edited.
 * @param note - What was typed; empty drops the instructions entirely.
 * @returns The change to save against the step.
 */
export function otpNoteChange(step: DraftStep, note: string): Partial<DraftStep> {
  const rest = { ...step.metadata };

  delete rest.note;

  return { metadata: note ? { ...rest, note } : rest };
}
