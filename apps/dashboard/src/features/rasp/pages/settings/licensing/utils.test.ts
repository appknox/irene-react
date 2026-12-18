import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildRaspLicence } from '@tests/factories/rasp-settings';

import {
  buildLicenceGrant,
  formatLedgerDay,
  licenceStateOf,
  licenceStateStatus,
  tallyLicences,
} from './utils';

const NOW = new Date('2026-12-18T12:00:00Z');
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 86_400_000).toISOString();

describe('licenceStateOf', () => {
  it('reads a revoked row as revoked, whatever its end', () => {
    expect(licenceStateOf({ state: 'revoked', endsAt: daysFromNow(90) }, NOW)).toBe('revoked');
  });

  it('reads a row past its end as expired, though it still says active', () => {
    expect(licenceStateOf({ state: 'active', endsAt: daysFromNow(-1) }, NOW)).toBe('expired');
  });

  it('reads a row ending exactly now as expired', () => {
    expect(licenceStateOf({ state: 'active', endsAt: NOW.toISOString() }, NOW)).toBe('expired');
  });

  it('reads a row with no end, or an end ahead, as active', () => {
    expect(licenceStateOf({ state: 'active', endsAt: null }, NOW)).toBe('active');
    expect(licenceStateOf({ state: 'active', endsAt: daysFromNow(1) }, NOW)).toBe('active');
  });
});

describe('licenceStateStatus', () => {
  it('colours only an active row green', () => {
    expect(licenceStateStatus('active')).toBe('ok');
    expect(licenceStateStatus('expired')).toBe('blocked');
    expect(licenceStateStatus('revoked')).toBe('blocked');
  });
});

describe('tallyLicences', () => {
  it('counts the active rows, those ending within 30 days, and the lapsed', () => {
    const soon = buildRaspLicence({ endsAt: daysFromNow(10) });
    const later = buildRaspLicence({ endsAt: daysFromNow(200) });
    const expired = buildRaspLicence({ endsAt: daysFromNow(-5) });
    const revoked = buildRaspLicence({ state: 'revoked' });

    const tally = tallyLicences([soon, later, expired, revoked], NOW);

    expect(tally.active).toEqual([soon, later]);
    expect(tally.endingSoon).toEqual([soon]);
    expect(tally.lapsed).toBe(2);
  });
});

describe('buildLicenceGrant', () => {
  const form = () => ({
    account: faker.internet.domainWord(),
    appId: '',
    platform: 'android',
    bundle: '',
    endsOn: '',
  });

  it('names no grant without an account', () => {
    expect(buildLicenceGrant({ ...form(), account: '  ' })).toBeNull();
  });

  it('grants every app when none is named, and no end when no day is', () => {
    const typed = form();

    expect(buildLicenceGrant(typed)).toEqual({
      account: typed.account,
      appId: '*',
      platform: 'android',
      bundle: '',
      endsAt: null,
    });
  });

  it('sends the last covered day as its end, and an unknown platform as every platform', () => {
    expect(buildLicenceGrant({ ...form(), platform: 'web', endsOn: '2027-08-31' })).toMatchObject({
      platform: '*',
      endsAt: '2027-08-31T23:59:59Z',
    });
  });
});

describe('formatLedgerDay', () => {
  it('reads the day of the instant, whatever the zone', () => {
    expect(formatLedgerDay('2027-08-31T23:59:59Z')).toBe('31 Aug 2027');
  });

  it('reads a missing day as a dash', () => {
    expect(formatLedgerDay(null)).toBe('—');
  });
});
