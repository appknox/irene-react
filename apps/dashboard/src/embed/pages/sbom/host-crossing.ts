import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

/** What a route's `beforeLoad` is given that says whether its page is being crossed to. */
export interface RouteCrossing {
  location: { pathname: string; href: string };
  preload: boolean;
}

const withoutTrailingSlash = (pathname: string) => pathname.replace(/\/$/, '');

/**
 * Hands the host a move to a page other than the one the address names.
 *
 * The host serves each SBOM page from a route of its own and does not hear of a
 * page opened in place, so every move between them is the host's to make. Where
 * the host takes it, this never settles: the screen then draws and writes
 * nothing before the host takes it down, and a later navigation replaces the
 * one left waiting. A page the address already names (the first mount, Back,
 * Forward), a preload, and a screen with no host all open in place.
 *
 * @param crossing - The page being loaded.
 * @returns A promise that never settles, where the host took the move.
 */
export function handOverCrossing({ location, preload }: RouteCrossing) {
  const isHere =
    withoutTrailingSlash(location.pathname) === withoutTrailingSlash(window.location.pathname);

  if (preload || isHere || !requestHostNavigation(location.href)) {
    return undefined;
  }

  return new Promise<void>(() => {
    /* Left unsettled: the host is taking the screen down. */
  });
}
