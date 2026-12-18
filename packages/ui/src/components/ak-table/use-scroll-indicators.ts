import { useEffect, type RefObject } from 'react';

/**
 * Keeps a table's two scroll indicators in step with what it has scrolled past.
 *
 * The edges change on every scroll event. Holding them in state re-rendered the
 * whole table that often, which is what made a fast drag stutter and the
 * indicators flicker, so they are written to directly instead and nothing above
 * them reconciles. It does nothing while neither edge is drawn.
 *
 * @param scrollerRef - The element that scrolls sideways.
 * @param leftRef - The edge the fixed column casts over what scrolls under it.
 * @param rightRef - The edge showing there is more to the right.
 */
export function useScrollIndicators(
  scrollerRef: RefObject<HTMLDivElement | null>,
  leftRef: RefObject<HTMLSpanElement | null>,
  rightRef: RefObject<HTMLSpanElement | null>
) {
  useEffect(() => {
    const scroller = scrollerRef.current;

    if (scroller === null || (leftRef.current === null && rightRef.current === null)) {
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
    };

    /*
      Where the fixed column ends, which is only measured when the table is
      laid out again. Measuring it per frame would force a layout on every one
      of them, which is the cost a fast drag cannot carry.
    */
    const placeLeftEdge = () => {
      const fixedColumn = scroller.querySelector('thead th:first-child');

      if (leftRef.current && fixedColumn instanceof HTMLElement) {
        leftRef.current.style.left = `${fixedColumn.offsetWidth}px`;
      }
    };

    /* One read a frame: a trackpad fires scroll far faster than the screen redraws. */
    const schedule = () => {
      frame = frame === 0 ? requestAnimationFrame(read) : frame;
    };

    const relayout = () => {
      placeLeftEdge();
      schedule();
    };

    placeLeftEdge();
    read();
    scroller.addEventListener('scroll', schedule, { passive: true });

    const observer = new ResizeObserver(relayout);

    observer.observe(scroller);

    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener('scroll', schedule);
      observer.disconnect();
    };
  }, [scrollerRef, leftRef, rightRef]);
}
