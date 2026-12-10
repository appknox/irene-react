import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  hasRequestedPrivacyModule,
  PRIVACY_REQUEST_KEY,
  rememberPrivacyModuleRequest,
} from './storage';

afterEach(() => {
  window.localStorage.removeItem(PRIVACY_REQUEST_KEY);
  vi.restoreAllMocks();
});

describe('hasRequestedPrivacyModule', () => {
  it('reads an ask that was made earlier', () => {
    window.localStorage.setItem(PRIVACY_REQUEST_KEY, 'true');

    expect(hasRequestedPrivacyModule()).toBe(true);
  });

  it('reads a browser that remembers nothing as not having asked', () => {
    expect(hasRequestedPrivacyModule()).toBe(false);
  });

  it('reads a locked-down browser as not having asked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(hasRequestedPrivacyModule()).toBe(false);
  });
});

describe('rememberPrivacyModuleRequest', () => {
  it('remembers the ask for the next visit', () => {
    rememberPrivacyModuleRequest();

    expect(window.localStorage.getItem(PRIVACY_REQUEST_KEY)).toBe('true');
  });

  it('carries on where the browser refuses to remember', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => rememberPrivacyModuleRequest()).not.toThrow();
  });
});
