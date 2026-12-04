import { useEffect, useRef, useState } from 'react';

/** How far the page scrolls before the header folds to one line. */
const COLLAPSE_AT = 64;

/** How close to the top the page comes back before the header opens again. */
const EXPAND_AT = 8;

/** A little longer than the header's fold transition, after which it has its open height again. */
const SETTLE_MS = 400;

/** The nearest ancestor that scrolls, which on a reporting page is the layout's main. */
const _scrollParent = (element: HTMLElement | null): HTMLElement | null => {
  for (let node = element?.parentElement ?? null; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) {
      return node;
    }
  }

  return null;
};

/**
 * Whether a report's header should fold to its compact form: once the page
 * has scrolled down a little, until it is back at the top.
 *
 * Folding makes the header shorter. If the page got shorter with it, a page
 * with little to scroll would be pulled back to the top and open the header
 * again, over and over. So the header keeps the place it had: what it gives up
 * becomes an empty margin under it, frame by frame as it folds and opens. The
 * page keeps one height whether the header is open or folded, so nothing below
 * it moves, nothing is added at the end of the page, and the same holds for a
 * report of any length. Scroll anchoring is off so the browser does not shift
 * the page while the header's height changes inside that place.
 *
 * It folds only on a page with at least the open header's height to scroll,
 * so that margin can always be scrolled out of view under it. A shorter page
 * keeps its header open, rather than ending in an empty stretch.
 *
 * @returns A ref for the header, and whether it is folded.
 */
export function useCollapseOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const header = ref.current;
    const scroller = _scrollParent(header);

    if (!header || !scroller) {
      return;
    }

    const { overflowAnchor } = scroller.style;
    const { marginBottom } = header.style;
    let isFolded = false;
    /* The header's height when it last began to fold; null once it has opened fully again. */
    let placeHeight: number | null = null;
    let settle: ReturnType<typeof setTimeout> | undefined;

    scroller.style.overflowAnchor = 'none';

    /* Follows the header's height as it changes, so header and margin together keep its place. */
    const keepPlace = () => {
      const gap = placeHeight === null ? 0 : Math.max(0, placeHeight - header.offsetHeight);

      header.style.marginBottom = gap ? `${gap}px` : marginBottom;
    };

    /* How far the page scrolls; the same folded or open, since the header keeps its place. */
    const scrollRoom = () => scroller.scrollHeight - scroller.clientHeight;

    const onScroll = () => {
      const next = isFolded
        ? scroller.scrollTop > EXPAND_AT
        : scroller.scrollTop > COLLAPSE_AT && scrollRoom() >= (placeHeight ?? header.offsetHeight);

      if (next === isFolded) {
        return;
      }

      isFolded = next;
      clearTimeout(settle);

      if (next) {
        /* Read before the header shrinks, so its place is its full open height. */
        placeHeight ??= header.offsetHeight;
      } else {
        /* Once open, its height is its own again: a resize while it was folded may have changed it. */
        settle = setTimeout(() => {
          placeHeight = null;
          keepPlace();
        }, SETTLE_MS);
      }

      setIsCollapsed(next);
    };

    const resizes = new ResizeObserver(keepPlace);

    resizes.observe(header);
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearTimeout(settle);
      resizes.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      scroller.style.overflowAnchor = overflowAnchor;
      header.style.marginBottom = marginBottom;
    };
  }, []);

  return [ref, isCollapsed] as const;
}
