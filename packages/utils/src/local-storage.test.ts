import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStoredValue, removeStoredValue, writeStoredValue } from '@irene/utils/local-storage';

/** Makes every call on the store throw, as a private window does. */
function breakTheStore() {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new Error('access denied');
  });
}

afterEach(() => {
  /* Restored first: clearing a store that is still mocked throws out of the hook. */
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('readStoredValue', () => {
  it('returns what is stored under the key', () => {
    window.localStorage.setItem('view', 'card');

    expect(readStoredValue('view')).toBe('card');
  });

  it('returns null when the key holds nothing', () => {
    expect(readStoredValue('view')).toBeNull();
  });

  it('falls back to the next key given', () => {
    window.localStorage.setItem('legacyView', 'list');

    expect(readStoredValue('view', 'legacyView')).toBe('list');
  });

  it('prefers the first key that holds a value', () => {
    window.localStorage.setItem('view', 'card');
    window.localStorage.setItem('legacyView', 'list');

    expect(readStoredValue('view', 'legacyView')).toBe('card');
  });

  it('reads an empty string rather than skipping to the next key', () => {
    window.localStorage.setItem('view', '');
    window.localStorage.setItem('legacyView', 'list');

    expect(readStoredValue('view', 'legacyView')).toBe('');
  });

  it('returns null when the store cannot be reached', () => {
    breakTheStore();

    expect(readStoredValue('view')).toBeNull();
  });
});

describe('writeStoredValue', () => {
  it('stores the value and says so', () => {
    expect(writeStoredValue('view', 'list')).toBe(true);
    expect(window.localStorage.getItem('view')).toBe('list');
  });

  it('says the value was not stored when the store cannot be reached', () => {
    breakTheStore();

    expect(writeStoredValue('view', 'list')).toBe(false);
  });
});

describe('removeStoredValue', () => {
  it('clears every key given', () => {
    window.localStorage.setItem('view', 'card');
    window.localStorage.setItem('legacyView', 'list');

    removeStoredValue('view', 'legacyView');

    expect(window.localStorage.getItem('view')).toBeNull();
    expect(window.localStorage.getItem('legacyView')).toBeNull();
  });

  it('does not throw when the store cannot be reached', () => {
    breakTheStore();

    expect(() => removeStoredValue('view')).not.toThrow();
  });
});
