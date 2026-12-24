import type { AnyRouter } from '@tanstack/react-router';

/** What a router is given to take a scrolling container back to the top. */
export interface PageScrollReset {
  /** For `scrollToTopSelectors`: the container, but only when the router moved to another page. */
  selector: () => Element | null;

  /** Follows the router's moves, so the selector knows whether the page changed. Returns the unsubscribe. */
  follow: (router: AnyRouter) => () => void;
}

/**
 * Takes a scrolling container back to the top when the router opens another page.
 *
 * The router scrolls the window on every move, but the page scrolls inside a
 * container of the layout's — this app's own `main`, or the host's when the
 * screen is embedded — which it leaves where it was, so the next page opened
 * part way down. The router resets whatever its `scrollToTopSelectors` name, on
 * every move, a changed filter included; naming the container only when the
 * pathname changed keeps a filter or a page of results from jumping the reader
 * back to the top.
 *
 * Back and Forward are unaffected where the router restores scroll positions:
 * a container it has a position for is restored rather than reset.
 *
 * @param findContainer - Finds the element that scrolls, read when the move lands.
 * @returns The selector to hand the router, and what follows its moves.
 */
export function createPageScrollReset(findContainer: () => Element | null): PageScrollReset {
  /* The first page opens wherever the container is, which is the top. */
  let isNewPage = true;

  return {
    selector: () => (isNewPage ? findContainer() : null),

    follow: (router) =>
      router.subscribe('onBeforeLoad', ({ pathChanged }) => {
        isNewPage = pathChanged;
      }),
  };
}
