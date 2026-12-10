/** Where the browser remembers that this organization has already asked. */
export const PRIVACY_REQUEST_KEY = 'privacyRequest';

/**
 * Whether support has already been asked about the privacy module.
 *
 * Remembered by the browser rather than the server, which is what irene does:
 * the request raises a ticket and has nothing to read back.
 *
 * @returns Whether the ask has already been made from this browser.
 */
export function hasRequestedPrivacyModule(): boolean {
  try {
    return window.localStorage.getItem(PRIVACY_REQUEST_KEY) === 'true';
  } catch {
    /* Storage is unavailable in a locked-down browser; the screen still works. */
    return false;
  }
}

/** Remembers that support has been asked, so the screen says so on the next visit. */
export function rememberPrivacyModuleRequest(): void {
  try {
    window.localStorage.setItem(PRIVACY_REQUEST_KEY, 'true');
  } catch {
    /* Nothing to do: the message still shows for the rest of this visit. */
  }
}
