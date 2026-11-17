import { useEffect, useRef, useState } from 'react';

/** How far the page scrolls before the header folds to one line. */
const COLLAPSE_AT = 64;

/** How close to the top the page comes back before the header opens again. */
const EXPAND_AT = 8;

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
 * Folding makes the header about 100px shorter, and so the page. On a page
 * with little to scroll, that alone would pull it back to the top and open
 * the header again, over and over. So while the header is folded, the space
 * it gave up is added under the page, which keeps the page as tall as before,
 * and scroll anchoring is off so the browser does not move the page by
 * however much the header shrank.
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

    const { overflowAnchor, paddingBottom } = scroller.style;
    const basePadding = getComputedStyle(scroller).paddingBottom;
    let isFolded = false;
    let openHeight = header.offsetHeight;

    scroller.style.overflowAnchor = 'none';

    /* Follows the header as it folds and opens, frame by frame, so the page's height never changes. */
    const keepHeight = () => {
      if (isFolded) {
        const gap = Math.max(0, openHeight - header.offsetHeight);

        scroller.style.paddingBottom = gap ? `calc(${basePadding} + ${gap}px)` : paddingBottom;
      } else {
        openHeight = header.offsetHeight;
        scroller.style.paddingBottom = paddingBottom;
      }
    };

    const onScroll = () => {
      const next = isFolded ? scroller.scrollTop > EXPAND_AT : scroller.scrollTop > COLLAPSE_AT;

      if (next !== isFolded) {
        isFolded = next;
        keepHeight();
        setIsCollapsed(next);
      }
    };

    const resizes = new ResizeObserver(keepHeight);

    resizes.observe(header);
    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      resizes.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      scroller.style.overflowAnchor = overflowAnchor;
      scroller.style.paddingBottom = paddingBottom;
    };
  }, []);

  return [ref, isCollapsed] as const;
}
