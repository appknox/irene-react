import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { DEFAULT_PRIVACY_TAB, PRIVACY_TABS, privacyTabTitle, toPrivacyTab } from './findings-tabs';

describe('toPrivacyTab', () => {
  it.each(Object.values(PRIVACY_TABS))('keeps %s, which this screen draws', (tab) => {
    expect(toPrivacyTab(tab)).toBe(tab);
  });

  it('falls back where the address names a tab this screen has not', () => {
    expect(toPrivacyTab('secrets')).toBe(DEFAULT_PRIVACY_TAB);
  });

  it('falls back where the address names none', () => {
    expect(toPrivacyTab()).toBe(DEFAULT_PRIVACY_TAB);
  });
});

describe('privacyTabTitle', () => {
  it.each([
    [PRIVACY_TABS.trackers, akMT('privacyModule.trackers')],
    [PRIVACY_TABS.dangerPerms, akMT('privacyModule.dangerPerms')],
    [PRIVACY_TABS.serverLocations, akMT('privacyModule.serverLocation')],
    [PRIVACY_TABS.pii, akMT('privacyModule.pii')],
  ])('names the %s findings', (tab, title) => {
    expect(privacyTabTitle(tab)).toBe(title);
  });

  it('names the default findings where the address names a tab this screen has not', () => {
    expect(privacyTabTitle('secrets')).toBe(akMT('privacyModule.trackers'));
  });
});
