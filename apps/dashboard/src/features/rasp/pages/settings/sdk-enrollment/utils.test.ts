import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { buildAndroidAppId, buildSha256 } from '@tests/factories/rasp-settings';

import { validateSdkEnrollment } from './utils';

const validForm = () => ({
  appId: buildAndroidAppId(),
  certSha256: buildSha256(),
  releaseDigest: buildSha256(),
});

describe('validateSdkEnrollment', () => {
  it('passes an Android application id and two lowercase SHA-256 digests', () => {
    expect(validateSdkEnrollment(validForm())).toEqual({});
  });

  it.each(['wallet', 'com..wallet', 'com.wallet-app', `com.${'a'.repeat(130)}`])(
    'refuses the application id %s',
    (appId) => {
      expect(validateSdkEnrollment({ ...validForm(), appId })).toEqual({
        appId: akMT('rasp.settings.sdk.appIdInvalid'),
      });
    }
  );

  it('refuses a digest in upper case or of the wrong length', () => {
    const form = validForm();

    expect(
      validateSdkEnrollment({
        ...form,
        certSha256: form.certSha256.toUpperCase().replace(/[0-9]/g, 'A'),
        releaseDigest: form.releaseDigest.slice(1),
      })
    ).toEqual({
      certSha256: akMT('rasp.settings.sdk.digestInvalid'),
      releaseDigest: akMT('rasp.settings.sdk.digestInvalid'),
    });
  });
});
