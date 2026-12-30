import {
  createMemoryHistory,
  createRouter,
  Navigate,
  RouterProvider,
  type AnyRoute,
  type AnyRouter,
} from '@tanstack/react-router';

import { useEffect, useState } from 'react';

import { holdScreen } from '@/embed/screen-wait';

/* What sits between the open page and the page the host named, as this app's own tabs read. */
const TITLE_SEPARATOR = ' | ';

/** The router of the screen mounted last, which is the only one that names the browser tab. */
let routerNamingTab: AnyRouter | undefined;

/** Sends an address none of a screen's routes matches to its first page. */
function RedirectToDefault({ to }: Readonly<{ to: string }>) {
  return <Navigate to={to} replace />;
}

/**
 * Builds the router one screen draws its pages with.
 *
 * On a memory history, so the host's routing never sees it: the address bar is
 * written separately, by the screen.
 *
 * @param routeTree - The pages the screen draws.
 * @param openingAddress - Where it opens.
 * @param defaultAddress - Where an address it cannot draw sends the reader.
 * @returns The router.
 */
function createScreenRouter(routeTree: AnyRoute, openingAddress: string, defaultAddress: string) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [openingAddress] }),
    defaultNotFoundComponent: () => <RedirectToDefault to={defaultAddress} />,
  });
}

interface EmbeddedScreenProps {
  /** The pages this screen draws, as its own route tree. */
  routeTree: AnyRoute;

  /** Where it opens: the address the host is at, or its own first page. */
  openingAddress: string;

  /** Where an address it cannot draw sends the reader. */
  defaultAddress: string;

  /**
   * Which of the host's routes serves an address.
   *
   * The screen draws every page itself either way; this only says how the
   * address is written. Pages one host route serves replace it, so the tabs of
   * a screen add no history entries. Crossing into what the host serves from
   * another of its routes is a page in its own right, so that is pushed and
   * Back returns to the page it was opened from.
   */
  hostRouteOf: (pathname: string) => string;

  /** Whether an address is one of this screen's pages at all. */
  drawsAddress: (pathname: string) => boolean;
}

/** What the open page is called, for the browser tab. The routes name it as this app's own do. */
const openPageTitle = (router: AnyRouter) => {
  const match = router.state.matches.at(-1);

  return match?.staticData.pageTitle?.(match) ?? '';
};

/**
 * One screen of this app, drawn inside a route of the host's.
 *
 * The screen holds a router of its own so its pages can be linked and matched,
 * on a memory history the host's routing never sees. What that router may do
 * stops at the host's own route boundaries: inside one, the address bar is
 * simply written to match, and crossing one is handed back to the host.
 *
 * @param props.routeTree - The pages this screen draws.
 * @param props.openingAddress - Where it opens.
 * @param props.defaultAddress - Where an address it cannot draw sends the reader.
 * @param props.hostRouteOf - Which of the host's routes serves an address.
 * @param props.drawsAddress - Whether an address is one of this screen's pages.
 */
export function EmbeddedScreen({
  routeTree,
  openingAddress,
  defaultAddress,
  hostRouteOf,
  drawsAddress,
}: Readonly<EmbeddedScreenProps>) {
  /* Built once per mount, so the screen opens at the address the host is at. */
  const [router] = useState(() => createScreenRouter(routeTree, openingAddress, defaultAddress));

  /*
    The router draws nothing until it has matched the address it opened at, so the wait is
    held until it has: told any earlier, the host would take its placeholder down over an
    empty screen.
  */
  useEffect(() => {
    const release = holdScreen();
    const stopWaiting = router.subscribe('onResolved', release);

    return () => {
      stopWaiting();
      release();
    };
  }, [router]);

  /*
    The address follows the open page, search and all, so a reload opens the
    screen as it was left. Pages within one of the host's routes replace it, so
    a screen's tabs add no history entries; crossing into another host route
    pushes, so Back returns to the page it was opened from. The screen draws
    both without being taken down and put up again.
  */
  useEffect(() => {
    const mountedOn = hostRouteOf(window.location.pathname);

    const followTheOpenPage = () => {
      const { pathname, searchStr } = router.state.location;
      const address = `${pathname}${searchStr}`;

      if (address === `${window.location.pathname}${window.location.search}`) {
        return;
      }

      const writeAddress =
        hostRouteOf(pathname) === mountedOn
          ? window.history.replaceState.bind(window.history)
          : window.history.pushState.bind(window.history);

      writeAddress(window.history.state, '', address);
    };

    followTheOpenPage();

    return router.subscribe('onResolved', followTheOpenPage);
  }, [router, hostRouteOf]);

  /*
    Back and Forward open the page they name. An address this screen does not
    draw is left to the host, so the two never write over each other.
  */
  useEffect(() => {
    const openAddressSteppedTo = () => {
      const { pathname, search } = window.location;

      if (!drawsAddress(pathname)) {
        return;
      }

      void router.navigate({ to: `${pathname}${search}`, replace: true });
    };

    window.addEventListener('popstate', openAddressSteppedTo);

    return () => window.removeEventListener('popstate', openAddressSteppedTo);
  }, [router, drawsAddress]);

  /*
    The browser tab names the open page, ahead of what the host named it.

    The host does not transition as these pages change, so its title would
    otherwise stay on whichever page the screen opened at. Where a page carries
    irene's whole title, that is the whole name; otherwise what the host set is
    kept as the rest of it, so the tab still reads out to the product.

    The host takes the screen down a tick after leaving it, when the next page may have
    named the tab already. The tab belongs to the screen mounted last, so this one stops
    naming it once another is up, and puts back what the host set only while the tab still
    reads what this screen wrote.
  */
  useEffect(() => {
    const hostTitle = document.title;
    let writtenTitle = hostTitle;

    routerNamingTab = router;

    const nameBrowserTab = (title: string) => {
      if (routerNamingTab !== router) {
        return;
      }

      document.title = title;
      writtenTitle = title;
    };

    const namePageInBrowserTab = () => {
      const page = openPageTitle(router);

      if (page === '') {
        nameBrowserTab(hostTitle);

        return;
      }

      nameBrowserTab(
        page.includes(TITLE_SEPARATOR) ? page : `${page}${TITLE_SEPARATOR}${hostTitle}`
      );
    };

    namePageInBrowserTab();

    const stopFollowing = router.subscribe('onResolved', namePageInBrowserTab);

    return () => {
      stopFollowing();

      if (routerNamingTab !== router) {
        return;
      }

      routerNamingTab = undefined;

      if (document.title === writtenTitle) {
        document.title = hostTitle;
      }
    };
  }, [router]);

  return <RouterProvider router={router} />;
}
