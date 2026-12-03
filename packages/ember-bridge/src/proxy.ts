import type { ProxyOptions } from 'vite';
import { isReactOwned } from './match.ts';

/** Where the Ember app's own dev server listens. */
const EMBER_ORIGIN = 'http://localhost:4210';

/*
  Paths the Ember app serves that no React route will ever claim: its bundles,
  its fonts and icons, and the live-reload channel its dev server opens.

  `/images` is forwarded although this app has a public/images of its own. The
  Ember app holds the full set and this app holds three of them, byte for byte
  the same, so forwarding costs nothing here and serves the Ember pages their
  remaining artwork. An image added to this app's public/images while a path is
  forwarded would not be found, so add it under src and import it instead.
*/
const EMBER_ASSET_PATHS = [
  '/assets',
  '/fonts',
  '/images',
  '/ak-icons.json',
  '/ember-cli-live-reload.js',
  '/_lr',
];

/**
 * Whether the browser asked for a page, which is what the list routes.
 * Anything else is a file, answered by whichever dev server holds it.
 *
 * @param accept - The request's Accept header, which is where a browser says
 * what it will take back.
 * @returns Whether HTML is among the types it will take.
 */
function browserAcceptsHtml(accept?: string): boolean {
  return accept?.includes('text/html') ?? false;
}

/**
 * What the dev server hands to the Ember app.
 *
 * Both apps answer on one port, as they do behind one domain once deployed, so
 * the session and its storage are shared and crossing between them is a plain
 * navigation rather than a change of origin.
 *
 * The Ember app is the default here as it is in the deployed server, so a page
 * neither app was asked about reaches the one that still has it.
 *
 * @returns Entries for `server.proxy`.
 */
export function emberProxy(): Record<string, ProxyOptions> {
  const assets = EMBER_ASSET_PATHS.map(
    (path) => [path, { target: EMBER_ORIGIN, ws: true }] as const
  );

  return {
    ...Object.fromEntries(assets),

    /*
      Every page this app has not taken over. No `ws`: the upgrade on this path
      is the dev server's own hot-reload channel, and forwarding it would leave
      this app without one.
    */
    '/': {
      target: EMBER_ORIGIN,

      bypass(req) {
        /* Parsed against an origin it never uses, to drop the query. */
        const { pathname } = new URL(req.url ?? '/', EMBER_ORIGIN);

        /* Returning the path serves it here; returning nothing forwards it. */
        return browserAcceptsHtml(req.headers.accept) && !isReactOwned(pathname)
          ? undefined
          : req.url;
      },
    },
  };
}
