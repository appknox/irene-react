import { describe, expect, it } from 'vitest';

import { buildPrivacySetting } from '@tests/factories';

import {
  geoSettingCountryCode,
  piiSettingLabel,
  setDraftList,
  toggleDraftSetting,
} from './settings-helpers';

describe('toggleDraftSetting', () => {
  it('records a switch that has moved', () => {
    expect(toggleDraftSetting({}, 'geo_in', false)).toEqual({ geo_in: false });
  });

  it('drops a switch that has moved back', () => {
    expect(toggleDraftSetting({ geo_in: false }, 'geo_in', true)).toEqual({});
  });

  it('leaves the other switches alone', () => {
    expect(toggleDraftSetting({ geo_us: true }, 'geo_in', false)).toEqual({
      geo_us: true,
      geo_in: false,
    });
  });
});

describe('setDraftList', () => {
  it('records a list that differs from the saved one', () => {
    expect(setDraftList({}, 'geo_custom_countries', ['IN'], [])).toEqual({
      geo_custom_countries: ['IN'],
    });
  });

  it('drops a list that matches the saved one whatever its order', () => {
    expect(setDraftList({}, 'geo_custom_countries', ['US', 'IN'], ['IN', 'US'])).toEqual({});
  });

  it('drops a list that has been put back', () => {
    expect(setDraftList({ geo_custom_countries: ['IN'] }, 'geo_custom_countries', [], [])).toEqual(
      {}
    );
  });
});

describe('geoSettingCountryCode', () => {
  it('reads the country out of the parameter name', () => {
    expect(geoSettingCountryCode(buildPrivacySetting({ settings_parameter: 'geo_in' }))).toBe('IN');
  });
});

describe('piiSettingLabel', () => {
  it('prefers the name used the world over', () => {
    expect(
      piiSettingLabel(buildPrivacySetting({ settings_parameter: 'pii_email_address' }))
    ).toEqual({
      isGlobal: true,
      label: expect.any(String),
    });
  });

  it('falls back to the parameter where there is no name for it', () => {
    const setting = buildPrivacySetting({ settings_parameter: 'pii_not_a_real_type' });

    expect(piiSettingLabel(setting)).toEqual({
      isGlobal: false,
      label: 'pii_not_a_real_type',
    });
  });
});
