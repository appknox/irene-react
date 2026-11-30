import {
  createMemoryHistory,
  createRouter,
  Navigate,
  RouterProvider,
  type AnyRoute,
  type AnyRouter,
} from '@tanstack/react-router';

import { useEffect, useState } from 'react';

import { requestHostNavigation } from '@/embed/host-navigation';

/* What sits between the open page and the page the host named, as this app's own tabs read. */
const TITLE_SEPARATOR = ' | ';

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
   * Moving between pages one host route serves is this screen's business, and
   * it writes the address itself. Opening a page another of the host's routes
   * serves is handed back, so the host transitions with us.
   */
  hostRouteOf: (pathname: string) => string;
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
 */
export function EmbeddedScreen({
  routeTree,
  openingAddress,
  defaultAddress,
  hostRouteOf,
}: Readonly<EmbeddedScreenProps>) {
  /* Built once per mount, so the screen opens at the address the host is at. */
  const [router] = useState(() =>
    createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [openingAddress] }),

      /* An address none of these routes matches opens the first of them rather than nothing. */
      defaultNotFoundComponent: function NotFound() {
        return <Navigate to={defaultAddress} replace />;
      },
    })
  );

  /*
    The address follows the open page and what that page is showing: the search
    carries each list's state, so a reload or a shared link opens the screen as
    it was left. Within one of the host's routes the address is simply written,
    replaced rather than pushed, so moving between those pages adds no history
    entries and Back leaves the screen. Leaving that route is handed to the host.
  */
  useEffect(() => {
    const mountedOn = hostRouteOf(window.location.pathname);

    const followTheOpenPage = () => {
      const { pathname, searchStr } = router.state.location;
      const address = `${pathname}${searchStr}`;

      if (address === `${window.location.pathname}${window.location.search}`) {
        return;
      }

      /*
        A page the host serves from another of its routes is handed back to it, so it
        transitions with us: its navigation lights the right entry and it names the page.
        It then mounts the screen for that page, which is a swap of its own template
        rather than the document being fetched again.
      */
      if (hostRouteOf(pathname) !== mountedOn && requestHostNavigation(address)) {
        return;
      }

      window.history.replaceState(window.history.state, '', address);
    };

    followTheOpenPage();

    return router.subscribe('onResolved', followTheOpenPage);
  }, [router, hostRouteOf]);

  /*
    The browser tab names the open page, ahead of what the host named it.

    The host does not transition as these pages change, so its title would
    otherwise stay on whichever page the screen opened at. Where a page carries
    irene's whole title, that is the whole name; otherwise what the host set is
    kept as the rest of it, so the tab still reads out to the product.
  */
  useEffect(() => {
    const hostTitle = document.title;

    const namePageInBrowserTab = () => {
      const page = openPageTitle(router);

      if (page === '') {
        document.title = hostTitle;

        return;
      }

      document.title = page.includes(TITLE_SEPARATOR)
        ? page
        : `${page}${TITLE_SEPARATOR}${hostTitle}`;
    };

    namePageInBrowserTab();

    const stopFollowing = router.subscribe('onResolved', namePageInBrowserTab);

    return () => {
      stopFollowing();
      document.title = hostTitle;
    };
  }, [router]);

  return <RouterProvider router={router} />;
}
