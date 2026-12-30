import { useEffect, type RefObject } from 'react';

/** The four edges a table can fade in, each left unset where the table does not draw it. */
export interface AkTableScrollEdges {
  left: RefObject<HTMLSpanElement | null>;
  right: RefObject<HTMLSpanElement | null>;
  top: RefObject<HTMLSpanElement | null>;
  bottom: RefObject<HTMLSpanElement | null>;
}

/** Whether an element is pinned in place while its container scrolls under it. */
function isSticky(element: Element) {
  return getComputedStyle(element).position === 'sticky';
}

/**
 * Keeps a table's scroll indicators in step with what it has scrolled past.
 *
 * The edges change on every scroll event. Holding them in state re-rendered the
 * whole table that often, which is what made a fast drag stutter and the
 * indicators flicker, so they are written to directly instead and nothing above
 * them reconciles. It does nothing while no edge is drawn.
 *
 * @param scrollerRef - The element that scrolls.
 * @param edges - The four edges, each holding null where that edge is not drawn.
 */
export function useScrollIndicators(
  scrollerRef: RefObject<HTMLDivElement | null>,
  edges: AkTableScrollEdges
) {
  const { left: leftRef, right: rightRef, top: topRef, bottom: bottomRef } = edges;

  useEffect(() => {
    const scroller = scrollerRef.current;
    const drawn = [leftRef, rightRef, topRef, bottomRef].some((edge) => edge.current !== null);

    if (scroller === null || !drawn) {
      return undefined;
    }

    let frame = 0;

    const read = () => {
      frame = 0;

      if (leftRef.current) {
        leftRef.current.style.opacity = scroller.scrollLeft > 0 ? '1' : '0';
      }

      if (rightRef.current) {
        /* A sub-pixel width leaves a fraction over at the end, which is not more content. */
        const beyond = scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft;

        rightRef.current.style.opacity = beyond > 1 ? '1' : '0';
      }

      if (topRef.current) {
        topRef.current.style.opacity = scroller.scrollTop > 0 ? '1' : '0';
      }

      if (bottomRef.current) {
        const below = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;

        bottomRef.current.style.opacity = below > 1 ? '1' : '0';
      }
    };

    /*
      Where the fixed column ends and where a pinned header ends, both of which
      are only measured when the table is laid out again. Measuring them per
      frame would force a layout on every one of them, which is the cost a fast
      drag cannot carry.
    */
    const placeEdges = () => {
      const fixedColumn = scroller.querySelector('thead th:first-child');
      const header = scroller.querySelector('thead');

      if (leftRef.current && fixedColumn instanceof HTMLElement) {
        leftRef.current.style.left = `${fixedColumn.offsetWidth}px`;
      }

      /* A header that scrolls away with the rows leaves the edge at the top of the table. */
      if (topRef.current && header instanceof HTMLElement) {
        topRef.current.style.top = isSticky(header) ? `${header.offsetHeight}px` : '0px';
      }
    };

    /* One read a frame: a trackpad fires scroll far faster than the screen redraws. */
    const schedule = () => {
      frame = frame === 0 ? requestAnimationFrame(read) : frame;
    };

    const relayout = () => {
      placeEdges();
      schedule();
    };

    placeEdges();
    read();
    scroller.addEventListener('scroll', schedule, { passive: true });

    const observer = new ResizeObserver(relayout);

    observer.observe(scroller);

    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener('scroll', schedule);
      observer.disconnect();
    };
  }, [scrollerRef, leftRef, rightRef, topRef, bottomRef]);
}
