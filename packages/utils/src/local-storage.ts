/*
  Storage is not always there to be read. A private window, a browser set to
  block site data and some managed installs all leave `window.localStorage`
  throwing on access rather than returning nothing, and a store that is full
  throws on the way in. Every reader here treats an unreachable store as an
  empty one, so a stored preference never decides whether the page draws.
*/

/**
 * What is stored under the first of `keys` that holds anything.
 *
 * Several keys are taken so a value written under an older name is still
 * found: pass the current key first and the one it replaced after it.
 *
 * @param keys - The keys to try, in order.
 * @returns The stored text, or null where no key holds one.
 */
export function readStoredValue(...keys: readonly string[]): string | null {
  try {
    for (const key of keys) {
      const stored = window.localStorage.getItem(key);

      if (stored !== null) {
        return stored;
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Stores text under a key.
 *
 * @param key - What to store it under.
 * @param value - The text to store.
 * @returns Whether the store took it.
 */
export function writeStoredValue(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);

    return true;
  } catch {
    return false;
  }
}

/**
 * Removes whatever is stored under each key.
 *
 * @param keys - The keys to clear.
 */
export function removeStoredValue(...keys: readonly string[]): void {
  try {
    for (const key of keys) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* A store that cannot be reached holds nothing to remove. */
  }
}
