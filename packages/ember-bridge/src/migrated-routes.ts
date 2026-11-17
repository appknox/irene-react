/*
  Which of the two apps serves a URL.

  Ember is the default: it still has every screen, so an unlisted path reaches
  the app that can render it. This file names the paths React has taken over.

  Data only. The rule that reads it is in `match.ts`, and both are read by the
  dev proxy, by the handover each app performs at navigation, and by the
  deployed server — so one edit here moves a URL everywhere.
*/

/**
 * The paths React serves. Everything else is Ember's.
 *
 * `/dashboard/settings` is that route and nothing else. `/dashboard/settings/*`
 * is everything under it and not the route itself. List both to take the whole
 * branch:
 *
 * ```ts
 * ['/dashboard/settings', '/dashboard/settings/*']
 * ```
 */
export const REACT_OWNED_PATHS: readonly string[] = ['/dashboard/reports', '/dashboard/reports/*'];

/**
 * The Ember URL for a React path that Ember spells differently.
 *
 * Read only on the way out, for a path React has a route for but has not taken
 * over.
 */
export const EMBER_PATH_BY_REACT_PATH: Record<string, string> = {
  '/security/download-app': '/security/downloadapp',
  '/security/purge-analysis': '/security/purgeanalysis',
};
