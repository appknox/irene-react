import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  hasRequestedSbom,
  HOST_SBOM_REQUEST_KEY,
  rememberSbomRequest,
  SBOM_REQUEST_KEY,
} from './storage';

/** What a browser throws when its settings deny the page any storage. */
const denied = () => {
  throw new DOMException('The operation is insecure.', 'SecurityError');
};

describe('the remembered SBOM request', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reads as not asked until a request is remembered', () => {
    expect(hasRequestedSbom()).toBe(false);

    rememberSbomRequest();

    expect(hasRequestedSbom()).toBe(true);
  });

  it('writes the namespaced key and the one the file report drawer reads', () => {
    rememberSbomRequest();

    expect(window.localStorage.getItem(SBOM_REQUEST_KEY)).toBe('true');
    expect(window.localStorage.getItem(HOST_SBOM_REQUEST_KEY)).toBe('true');
  });

  it.each([SBOM_REQUEST_KEY, HOST_SBOM_REQUEST_KEY])(
    'reads as asked when only %s is set',
    (key) => {
      window.localStorage.setItem(key, 'true');

      expect(hasRequestedSbom()).toBe(true);
    }
  );

  it('reads as not asked when a key holds anything but true', () => {
    window.localStorage.setItem(SBOM_REQUEST_KEY, 'false');

    expect(hasRequestedSbom()).toBe(false);
  });

  it('reads as not asked in a browser that denies reading its storage', () => {
    rememberSbomRequest();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

    expect(hasRequestedSbom()).toBe(false);
  });

  it('goes on without remembering in a browser that denies writing to its storage', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);

    expect(rememberSbomRequest).not.toThrow();
    expect(write).toHaveBeenCalled();
    expect(hasRequestedSbom()).toBe(false);
  });

  it('leaves a failure that is not the browser denying storage to be reported', () => {
    const failure = new TypeError('not a storage failure');

    const fail = () => {
      throw failure;
    };

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail);

    expect(hasRequestedSbom).toThrow(failure);
    expect(rememberSbomRequest).toThrow(failure);
  });
});
