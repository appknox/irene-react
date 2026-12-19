import {
  EMBED_ASSET_BASE,
  loadEmbedScript,
} from 'irene/utils/load-embed-script';

/*
  Handing a URL over to the React app.

  The server decides which app answers a URL, but it is only asked when the
  browser requests a document. An in-app transition to a page React has taken
  over would render this app's own screen instead, so it is turned into a page
  load and the server is asked again.

  This is the counterpart of the handover the React app performs. Both read the
  same list — the file below is built from the source the React app compiles
  in — so neither claims a page the other owns.
*/

/** The list, staged beside the embed bundle by the React build. */
const MIGRATED_ROUTES_URL = `${EMBED_ASSET_BASE}/migrated-routes.js`;

/* Where this direction records its attempts. */
const HANDOVER_KEY = 'irene:react-handover';

interface MigratedRoutes {
  isReactOwned(pathname: string): boolean;
  rememberAttempt(key: string, pathname: string): boolean;
}

/* Absent until the list has loaded, which leaves every page this app's. */
let migratedRoutes: MigratedRoutes | undefined;

/**
 * Fetches the list, once per page load.
 *
 * A list that cannot be read leaves this app serving every page, which is
 * what it did before any page moved.
 */
export async function loadMigratedRoutes(): Promise<void> {
  try {
    migratedRoutes = await loadEmbedScript<MigratedRoutes>(
      MIGRATED_ROUTES_URL,
      {
        publishedAs: 'ireneMigratedRoutes',
      }
    );
  } catch {
    migratedRoutes = undefined;
  }
}

/**
 * The URL to load, for a transition the React app should answer.
 *
 * @param url - Where the transition is headed.
 * @returns The URL to load, or nothing where this app serves it.
 */
export function startReactHandover(url: string): string | undefined {
  if (!migratedRoutes) {
    return undefined;
  }

  const { pathname } = new URL(url, window.location.origin);

  return migratedRoutes.isReactOwned(pathname) &&
    migratedRoutes.rememberAttempt(HANDOVER_KEY, pathname)
    ? url
    : undefined;
}
