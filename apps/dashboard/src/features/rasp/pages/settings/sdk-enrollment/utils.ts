import { akMT } from '@irene/translations/intl';

/** The fields of an SDK enrollment the member types. */
export type SdkEnrollmentField = 'appId' | 'certSha256' | 'releaseDigest';

/** An Android application id: two or more dot-separated segments of letters, digits and `_`. */
const ANDROID_APP_ID = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/;

/** A SHA-256 digest as the enrollment API reads it: 64 lowercase hex characters. */
const SHA256 = /^[0-9a-f]{64}$/;

/**
 * Checks an enrollment before it is sent, with the limits the enrollment API
 * applies: an Android application id of at most 128 characters, and two
 * SHA-256 digests in lowercase hex.
 *
 * @param form - The fields, trimmed.
 * @returns A message for each field that fails, empty when all pass.
 */
export function validateSdkEnrollment(form: Readonly<Record<SdkEnrollmentField, string>>) {
  const errors: Partial<Record<SdkEnrollmentField, string>> = {};

  if (!ANDROID_APP_ID.test(form.appId) || form.appId.length > 128) {
    errors.appId = akMT('rasp.settings.sdk.appIdInvalid');
  }

  if (!SHA256.test(form.certSha256)) {
    errors.certSha256 = akMT('rasp.settings.sdk.digestInvalid');
  }

  if (!SHA256.test(form.releaseDigest)) {
    errors.releaseDigest = akMT('rasp.settings.sdk.digestInvalid');
  }

  return errors;
}
