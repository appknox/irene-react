import {
  createMemoryHistory,
  createRouter,
  Navigate,
  RouterProvider,
  type AnyRoute,
  type AnyRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';

import { useEffect, useState } from 'react';

import { RouteError } from '@/components/route-error';
import { holdScreen } from '@/embed/screen-wait';
import { DASHBOARD_MAIN_SCROLL_CONTAINER_ID } from '@/layouts/dashboard-layout/scroll-container';
import { createPageScrollReset, type PageScrollReset } from '@/utils/page-scroll-reset';

/* What sits between the open page and the page the host named, as this app's own tabs read. */
const TITLE_SEPARATOR = ' | ';

/**
 * The route error card this app's signed-in routes show, without the sign-out
 * the host's own bar already offers.
 *
 * @param props - The failure and the router's reset, as the router hands them over.
 */
function EmbeddedRouteError(props: Readonly<ErrorComponentProps>) {
  return <RouteError {...props} offersLogout={false} />;
}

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
 * The page scrolls in the host's main container rather than the window, so
 * that container is taken back to the top when the screen opens another page,
 * as the host's own routes do on entering. A changed filter leaves it where it is.
 *
 * A guard or loader that fails draws this app's route error card, as the
 * signed-in routes of this app's own router do, rather than the router's
 * untranslated default.
 *
 * @param routeTree - The pages the screen draws.
 * @param openingAddress - Where it opens.
 * @param defaultAddress - Where an address it cannot draw sends the reader.
 * @param scrollReset - Names the host's container when the page changed.
 * @returns The router.
 */
function createScreenRouter(
  routeTree: AnyRoute,
  openingAddress: string,
  defaultAddress: string,
  scrollReset: PageScrollReset
) {
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [openingAddress] }),
    defaultNotFoundComponent: () => <RedirectToDefault to={defaultAddress} />,
    defaultErrorComponent: EmbeddedRouteError,
    scrollToTopSelectors: [scrollReset.selector],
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
  const [scrollReset] = useState(() =>
    createPageScrollReset(() => document.getElementById(DASHBOARD_MAIN_SCROLL_CONTAINER_ID))
  );

  /* Built once per mount, so the screen opens at the address the host is at. */
  const [router] = useState(() =>
    createScreenRouter(routeTree, openingAddress, defaultAddress, scrollReset)
  );

  useEffect(() => scrollReset.follow(router), [router, scrollReset]);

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

    The boundary is read against the address the bar holds now, not the one the
    screen opened at: on a screen that spans several host routes, a move back to
    the opening page from another one crosses a boundary and is pushed.

    Only a move the screen's router pushed may push. One it replaced — a guard's
    redirect, a page sending a failed load back — replaces the address too, as
    does the first page the screen settles on, so Back never returns to an
    address that only redirects again. A push followed by a redirect before the
    page settles still counts as a push, as the browser's own history would.
  */
  useEffect(() => {
    let writeSincePageSettled: 'push' | 'replace' | undefined;

    const stopRecording = router.history.subscribe(({ action }) => {
      if (action.type === 'PUSH') {
        writeSincePageSettled = 'push';
      } else if (action.type === 'REPLACE' && writeSincePageSettled !== 'push') {
        writeSincePageSettled = 'replace';
      }
    });

    const followTheOpenPage = () => {
      const { pathname, searchStr } = router.state.location;
      const address = `${pathname}${searchStr}`;
      const pushed = writeSincePageSettled === 'push';

      writeSincePageSettled = undefined;

      if (address === `${window.location.pathname}${window.location.search}`) {
        return;
      }

      const writeAddress =
        pushed && hostRouteOf(pathname) !== hostRouteOf(window.location.pathname)
          ? window.history.pushState.bind(window.history)
          : window.history.replaceState.bind(window.history);

      writeAddress(window.history.state, '', address);
    };

    followTheOpenPage();

    const stopFollowing = router.subscribe('onResolved', followTheOpenPage);

    return () => {
      stopRecording();
      stopFollowing();
    };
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
    the host's whole title, that is the whole name; otherwise what the host set is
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
