import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  hasRequestedStoreReleaseReadiness,
  rememberStoreReleaseReadinessRequest,
  STORE_RELEASE_READINESS_REQUEST_KEY,
} from '@/features/store-release-readiness/utils/upsell-storage';

afterEach(() => {
  window.localStorage.removeItem(STORE_RELEASE_READINESS_REQUEST_KEY);
  vi.restoreAllMocks();
});

describe('hasRequestedStoreReleaseReadiness', () => {
  it('reads an ask that was made earlier', () => {
    window.localStorage.setItem(STORE_RELEASE_READINESS_REQUEST_KEY, 'true');

    expect(hasRequestedStoreReleaseReadiness()).toBe(true);
  });

  it('reads a browser that remembers nothing as not having asked', () => {
    expect(hasRequestedStoreReleaseReadiness()).toBe(false);
  });

  it('reads a locked-down browser as not having asked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(hasRequestedStoreReleaseReadiness()).toBe(false);
  });
});

describe('rememberStoreReleaseReadinessRequest', () => {
  it('remembers the ask under the namespaced key', () => {
    rememberStoreReleaseReadinessRequest();

    expect(window.localStorage.getItem('irene:store-release-readiness-request')).toBe('true');
  });

  it('carries on where the browser refuses to remember', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => rememberStoreReleaseReadinessRequest()).not.toThrow();
  });
});
