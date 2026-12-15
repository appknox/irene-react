import { describe, expect, it } from 'vitest';
import { DEFAULT_PRIVACY_TAB, PRIVACY_TABS, toPrivacyTab } from './findings-tabs';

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
