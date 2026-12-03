/*
  The guard both handovers share.

  Each app hands a URL it does not own to the other. If they ever disagree the
  browser would load one, be sent back, and load again without end, so an
  attempt is recorded and the same path is not handed over twice running.
*/

/** How long a handover has to land in, before the path may be handed over again. */
const TIMEOUT_MS = 5_000;

/**
 * Records an attempt at handing a path over, and says whether to go ahead.
 *
 * Storage is unavailable in a private window and throws rather than returning
 * nothing, in which case the handover goes ahead unguarded: a page that loads
 * is worth more than one held back by a guard that cannot record anything.
 *
 * @param key - Where the attempting app records it. One key per direction, so
 * neither app reads the other's attempt as its own.
 * @param pathname - The path being handed over.
 * @returns Whether to go ahead.
 */
export function rememberAttempt(key: string, pathname: string): boolean {
  try {
    const previous = sessionStorage.getItem(key);

    if (previous) {
      const [attempted, at] = previous.split('@');

      if (attempted === pathname && Date.now() - Number(at) < TIMEOUT_MS) {
        sessionStorage.removeItem(key);

        return false;
      }
    }

    sessionStorage.setItem(key, `${pathname}@${Date.now()}`);

    return true;
  } catch {
    return true;
  }
}
