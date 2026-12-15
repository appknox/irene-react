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
  /*
    The privacy module, which draws both the list and one app's findings.

    The host mounts it under two names because it serves the two from routes of
    its own, each naming the component its template was written against. Both
    open the same screen, which reads which page to draw off the address.
  */
  PrivacyAppList: lazy(async () => ({
    default: (await import('./privacy')).PrivacyModule,
  })),

  PrivacyAppDetails: lazy(async () => ({
    default: (await import('./privacy')).PrivacyModule,
  })),

  /* What the module is, for an organization that has not bought it. */
  PrivacyUpselling: lazy(async () => ({
    default: (await import('@/features/dashboard/pages/privacy-module/upselling'))
      .PrivacyUpsellingPage,
  })),
} satisfies Record<string, EmbeddablePage>;

/** The names a host may ask for. Read from the registry, so adding a page adds a name. */
export type EmbeddablePageName = keyof typeof EMBEDDABLE_PAGES;

/*
  What stands in for a page while its chunk is fetched.

  A page that draws its own frame registers a placeholder shaped like that
  frame, so the chrome is not withheld until the chunk lands. Anything left out
  here falls back to the generic panel placeholder.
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
