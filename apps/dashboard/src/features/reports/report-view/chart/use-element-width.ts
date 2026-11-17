import { useLayoutEffect, useRef, useState } from 'react';

/** The width a chart starts at before it is measured, as the design assumes. */
const INITIAL_WIDTH = 760;

/**
 * The width of an element, kept current as it resizes, so the chart can lay
 * itself out to fit.
 *
 * @returns A ref for the element, and its width.
 */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(INITIAL_WIDTH);

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    const measure = () => setWidth(element.offsetWidth || INITIAL_WIDTH);
    const observer = new ResizeObserver(measure);

    measure();
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}
