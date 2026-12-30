import { getApiFieldErrors, unlessRateLimited } from '@irene/api/utils/errors';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

/**
 * Whether the server refused a step because it needs an OTP, or because the
 * OTP it was given is wrong. Both answer with a message on the `otp` field.
 *
 * @param error - Whatever the request rejected with.
 * @returns Whether the refusal names the OTP.
 */
export const isOtpRefusal = (error: unknown) => Boolean(getApiFieldErrors(error).otp?.length);

/**
 * Tells the user why a step that carried an OTP was refused: the code was
 * wrong, or something else went wrong. A throttled account is already shown
 * the rate-limit notice, so it is told nothing more.
 */
export const notifyOtpStepFailed = unlessRateLimited((error: unknown) => {
  akNotify.error(isOtpRefusal(error) ? akMT('invalidOTP') : akMT('somethingWentWrong'));
});

/**
 * Sends a code once one is typed, and says a code is needed when none is.
 * Used before every step that carries a code.
 *
 * @param otp - The code typed so far.
 * @param send - Sends it.
 */
export function sendOtpIfTyped(otp: string, send: () => void) {
  if (otp) {
    send();
  } else {
    akNotify.error(akMT('enterOTP'));
  }
}

/**
 * Which MFA method an account has on. Email takes precedence, so an account
 * somehow on both is reported as being on email.
 *
 * @param isEmailMfaEnabled - Whether a code is sent to the account's address.
 * @param isAppMfaEnabled - Whether an authenticator app is set up.
 * @returns The method in use, or `NONE` where neither is on.
 */
export function getEnabledMfaMethod(isEmailMfaEnabled: boolean, isAppMfaEnabled: boolean) {
  if (isEmailMfaEnabled) {
    return ENUMS.MFA_METHOD.HOTP;
  }

  if (isAppMfaEnabled) {
    return ENUMS.MFA_METHOD.TOTP;
  }

  return ENUMS.MFA_METHOD.NONE;
}
