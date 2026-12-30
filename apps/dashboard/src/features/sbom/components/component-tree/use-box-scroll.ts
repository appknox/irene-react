import { useEffect, useState, type RefObject } from 'react';

/* The scroll thresholds: how far the box must overflow, and how far a row must be outside it. */
const OVERFLOW_BUFFER_PX = 10;
const OUT_OF_VIEW_PX = 50;

/** What the scroll box can be scrolled to. */
interface BoxScroll {
  /** Whether it overflows enough to offer "Go to Top". */
  overflows: boolean;
  canScrollUp: boolean;
  canScrollDown: boolean;
}

const AT_REST: BoxScroll = { overflows: false, canScrollUp: false, canScrollDown: false };

function readBoxScroll(box: HTMLElement): BoxScroll {
  const { scrollHeight, clientHeight, scrollTop } = box;

  return {
    overflows: scrollHeight > clientHeight + OVERFLOW_BUFFER_PX,
    canScrollUp: scrollTop > 0,
    canScrollDown: scrollTop + clientHeight < scrollHeight - 1,
  };
}

/** Calls `measure` when the box is scrolled, and when it or its content changes size. */
function watchBox(box: HTMLElement, measure: () => void) {
  const observer = new ResizeObserver(measure);

  observer.observe(box);

  if (box.firstElementChild) {
    observer.observe(box.firstElementChild);
  }

  box.addEventListener('scroll', measure, { passive: true });
  measure();

  return () => {
    observer.disconnect();
    box.removeEventListener('scroll', measure);
  };
}

/** Where the box stands, kept up with scrolling and resizing. */
export function useBoxScroll(box: HTMLElement | null) {
  const [scroll, setScroll] = useState(AT_REST);

  useEffect(() => {
    if (!box) {
      return undefined;
    }

    return watchBox(box, () => {
      const next = readBoxScroll(box);

      setScroll((held) =>
        held.overflows === next.overflows &&
        held.canScrollUp === next.canScrollUp &&
        held.canScrollDown === next.canScrollDown
          ? held
          : next
      );
    });
  }, [box]);

  return scroll;
}

/** Whether a row is more than 50px outside the box, above or below. */
function isOutOfView(box: HTMLElement, row: HTMLElement) {
  const boxRect = box.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();

  return (
    rowRect.top < boxRect.top - OUT_OF_VIEW_PX || rowRect.bottom > boxRect.bottom + OUT_OF_VIEW_PX
  );
}

/**
 * Whether a row has scrolled out of the box.
 *
 * @param box - The scroll box.
 * @param rowRef - The row.
 * @param isWatched - Whether anything depends on the answer; `false` answers `false`.
 */
export function useIsOutOfView(
  box: HTMLElement | null,
  rowRef: RefObject<HTMLElement | null>,
  isWatched: boolean
) {
  const [isOutside, setIsOutside] = useState(false);

  useEffect(() => {
    if (!box || !isWatched) {
      return undefined;
    }

    return watchBox(box, () => {
      setIsOutside(rowRef.current !== null && isOutOfView(box, rowRef.current));
    });
  }, [box, rowRef, isWatched]);

  return isWatched && isOutside;
}
