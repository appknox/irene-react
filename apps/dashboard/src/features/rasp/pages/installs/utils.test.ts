import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { raspInstallStateLabel, raspInstallStatus, raspRiskTone } from './utils';

describe('raspInstallStatus', () => {
  it.each([
    ['registered', 'ok'],
    ['quarantined', 'warned'],
    ['revoked', 'blocked'],
    ['tombstoned', 'off'],
  ])('reads a %s install as %s', (state, status) => {
    expect(raspInstallStatus(state)).toBe(status);
  });
});

describe('raspInstallStateLabel', () => {
  it('names a state the registry records in the account language', () => {
    expect(raspInstallStateLabel('revoked')).toBe(akMT('rasp.installs.list.states.revoked'));
  });

  it('reads any other state as the API spelled it', () => {
    expect(raspInstallStateLabel('tombstoned')).toBe('tombstoned');
  });
});

describe('raspRiskTone', () => {
  it.each([
    [70, 'error'],
    [69, 'warn'],
    [40, 'warn'],
    [39, 'success'],
  ])('reads a score of %i in %s', (score, tone) => {
    expect(raspRiskTone(score)).toBe(tone);
  });
});
