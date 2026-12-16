/** Where the browser remembers that this organization has already asked. */
export const STORE_RELEASE_READINESS_REQUEST_KEY = 'irene:store-release-readiness-request';

/**
 * Whether support has already been asked about Store Release Readiness.
 *
 * Remembered by the browser rather than the server: the request raises a
 * ticket and has nothing to read back.
 *
 * @returns Whether the ask has already been made from this browser.
 */
export function hasRequestedStoreReleaseReadiness(): boolean {
  try {
    return window.localStorage.getItem(STORE_RELEASE_READINESS_REQUEST_KEY) === 'true';
  } catch {
    /* Storage is unavailable in a locked-down browser; the screen still works. */
    return false;
  }
}

/** Remembers that support has been asked, so the screen says so on the next visit. */
export function rememberStoreReleaseReadinessRequest(): void {
  try {
    window.localStorage.setItem(STORE_RELEASE_READINESS_REQUEST_KEY, 'true');
  } catch {
    /* Nothing to do: the message still shows for the rest of this visit. */
  }
}
