import { EMBER_PATH_BY_REACT_PATH, REACT_OWNED_PATHS } from './migrated-routes.ts';

/** What an entry ends with to mean the paths under it. */
const CHILDREN = '/*';

/* Longest first, so the most specific match wins. Sorted once: a lookup runs
   on every navigation. */
const RENAMED_REACT_PATHS = Object.keys(EMBER_PATH_BY_REACT_PATH).sort(
  (one, other) => other.length - one.length
);

/**
 * Whether a path sits at or under another.
 *
 * Matches on whole segments, so `/dashboard/store-monitoring` is not under
 * `/dashboard/store`.
 *
 * @param pathname - The path being tested.
 * @param base - The path it may sit under.
 * @returns Whether `pathname` is `base` or below it.
 */
function pathStartsWith(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Whether an entry claims a path.
 *
 * A bare entry claims that route alone. An entry ending in `/*` claims what
 * sits under it and not the route itself, so a branch can be taken a tab at a
 * time. A trailing slash is the route, not a child of it.
 *
 * @param pathname - The path being tested.
 * @param entry - The entry that may claim it.
 * @returns Whether `entry` claims `pathname`.
 */
export function ownsPath(pathname: string, entry: string): boolean {
  if (!entry.endsWith(CHILDREN)) {
    return pathname === entry;
  }

  const base = entry.slice(0, -CHILDREN.length);

  return pathname.startsWith(`${base}/`) && pathname.length > base.length + 1;
}

/**
 * Whether React serves a path.
 *
 * @param pathname - The path being asked for.
 * @param owned - The list to read. Passed by the tests, which need a list
 * that is not empty.
 * @returns Whether a path React has taken over owns it.
 */
export function isReactOwned(pathname: string, owned = REACT_OWNED_PATHS): boolean {
  return owned.some((entry) => ownsPath(pathname, entry));
}

/**
 * The Ember URL a path hands over to.
 *
 * What follows a matched path is carried across unchanged, so the ids in a
 * path reach Ember.
 *
 * @param pathname - The path the browser is on.
 * @param owned - The list to read. Passed by the tests, which need a list
 * that is not empty.
 * @returns The Ember path, or nothing where React serves it.
 */
export function findEmberPath(pathname: string, owned = REACT_OWNED_PATHS): string | undefined {
  if (isReactOwned(pathname, owned)) {
    return undefined;
  }

  const renamed = RENAMED_REACT_PATHS.find((path) => pathStartsWith(pathname, path));

  return renamed
    ? `${EMBER_PATH_BY_REACT_PATH[renamed]}${pathname.slice(renamed.length)}`
    : pathname;
}
