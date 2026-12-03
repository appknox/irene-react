import { findEmberPath } from './match.ts';
import { rememberAttempt } from './redirect-loop-guard.ts';

/*
  Handing a URL over to the Ember app.

  The server decides which app answers a URL, but it is only asked when the
  browser requests a document. An in-app navigation to a page Ember still owns
  would resolve to not-found here, so it is turned into a page load.

  This is the counterpart of the handover the Ember app performs. Both sides
  read the same list, so neither claims a page the other owns.
*/

/* Where this direction records its attempts. */
const HANDOVER_KEY = 'irene:ember-handover';

/*
  Handing over replaces the document, so it only means anything where there is
  one. Under the memory history the tests run on, the router would abandon the
  navigation and never arrive, so this stays off until the browser entry point
  turns it on.
*/
let handsOver = false;

/** Lets navigations be handed over to the Ember app. Called once, at startup. */
export function enableEmberHandover(): void {
  handsOver = true;
}

/**
 * The Ember URL a navigation hands over to.
 *
 * @param pathname - Where the navigation is headed.
 * @returns The URL to load, or nothing where this app serves the path.
 */
export function startEmberHandover(pathname: string): string | undefined {
  if (!handsOver) {
    return undefined;
  }

  const emberPath = findEmberPath(pathname);

  return emberPath && rememberAttempt(HANDOVER_KEY, pathname) ? emberPath : undefined;
}
