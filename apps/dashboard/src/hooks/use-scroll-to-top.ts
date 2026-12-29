import { useCallback, useEffect } from 'react';

/*
  The host scrolls a container of its own rather than the document, so a page
  opened from part-way down a list would otherwise start part-way down itself.
  Standing alone, with no host around this app, the document is what scrolls.
*/
const HOST_SCROLLER = '#ak-dashboard-main-scroll-container';

interface ScrollToTopOptions {
  container?: string;
  behavior?: ScrollBehavior;
}

/**
 * Puts whatever is scrolled back to the top once the page is drawn, and returns
 * a callback that does the same on demand.
 *
 * @param options.container - A selector for the element that scrolls, the host's own by default.
 * @param options.behavior - How the top is reached, running up by default.
 * @returns A callback that scrolls to the top, taking a behavior of its own.
 */
export function useScrollToTop({
  container = HOST_SCROLLER,
  behavior = 'smooth',
}: Readonly<ScrollToTopOptions> = {}) {
  const scrollToTop = useCallback(
    (scrollBehavior: ScrollBehavior = behavior) => {
      document.querySelector(container)?.scrollTo({ top: 0, left: 0, behavior: scrollBehavior });
      window.scrollTo({ top: 0, left: 0, behavior: scrollBehavior });
    },
    [container, behavior]
  );

  useEffect(() => scrollToTop(), [scrollToTop]);

  return scrollToTop;
}
