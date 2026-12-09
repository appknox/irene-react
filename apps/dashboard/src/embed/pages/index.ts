import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/** What a page rendered inside a host may be handed. */
export type EmbeddablePage = LazyExoticComponent<ComponentType<Record<string, unknown>>>;

/*
  The pages a host may render by name.

  Each is loaded on demand, so a host downloads the screen it named and none of
  the others. A page is added here once it is migrated and a host wants it
  inside one of its own routes.

  A screen that needs more than its own component — its own router for tabs,
  say — gets a file of its own in this directory and is registered from there.
*/
export const EMBEDDABLE_PAGES = {
  /* The organization's name, its tabs and the pane each tab names. */
  Organization: lazy(async () => ({
    default: (await import('./organization')).Organization,
  })),

  /*
    The organization's settings: the four tabs, and the two service account screens that
    sit under them. The host serves those two from routes of their own and mounts this
    screen on each, so it opens at whichever page the address names.
  */
  OrganizationSettings: lazy(async () => ({
    default: (await import('./organization-settings')).OrganizationSettings,
  })),
} satisfies Record<string, EmbeddablePage>;

/** The names a host may ask for. Read from the registry, so adding a page adds a name. */
export type EmbeddablePageName = keyof typeof EMBEDDABLE_PAGES;

/*
  What stands in for a page while its chunk is fetched.

  A page may register a placeholder shaped like the frame it draws, which says this app
  draws the whole wait itself: its host should then hold no placeholder of its own.
  Registering nothing leaves the wait to the host, which keeps its own placeholder up
  until this app reports it has content.

  The organization's pages leave it to the host. This app can draw nothing at all until
  its bundle has been fetched and parsed, and on a slow connection that is a visible gap
  with the page blank; the host draws for them from the moment its own route is entered.

  Imported rather than lazy: a placeholder that had to be fetched could not
  stand in for a fetch.
*/
const PAGE_SKELETONS: Partial<Record<EmbeddablePageName, ComponentType>> = {};

/**
 * Finds the placeholder registered for a page.
 *
 * @param name - The name the host asked for.
 * @returns The page's own placeholder, or nothing where it has none.
 */
export function findPageSkeleton(name: string): ComponentType | undefined {
  return Object.hasOwn(PAGE_SKELETONS, name)
    ? PAGE_SKELETONS[name as EmbeddablePageName]
    : undefined;
}

/*
  Looked up through a Map rather than by indexing the registry: a host names
  the page at runtime and may name one that does not exist, which indexing an
  object of known keys would not admit.
*/
const pagesByName = new Map<string, EmbeddablePage>(Object.entries(EMBEDDABLE_PAGES));

/**
 * Finds a page by the name a host asked for.
 *
 * @param name - The name the host asked for.
 * @returns The page, or nothing where no page is registered under that name.
 */
export function findEmbeddablePage(name: string): EmbeddablePage | undefined {
  return pagesByName.get(name);
}
