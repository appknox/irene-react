import { useState, type FocusEvent, type MouseEvent, type RefObject } from 'react';
import type { ChartHover } from '@/features/reports/components/chart/chart-category';

/**
 * The category the pointer or keyboard is on, and where its tooltip goes: the
 * pointer's place, or the middle of the focused element, inside the chart's box.
 *
 * @param box - The element the tooltip is positioned inside.
 * @returns The hover, a setter for a place of the caller's own, a handler for a category's mouse or focus event, and one that clears it.
 */
export function useChartHover(box: RefObject<HTMLElement | null>) {
  const [hover, setHover] = useState<ChartHover | null>(null);

  const onHover = (event: MouseEvent<Element> | FocusEvent<Element>, index: number) => {
    const bounds = box.current?.getBoundingClientRect();

    if (!bounds) {
      return;
    }

    if ('clientX' in event) {
      setHover({ index, x: event.clientX - bounds.left, y: event.clientY - bounds.top });

      return;
    }

    const target = event.currentTarget.getBoundingClientRect();

    setHover({
      index,
      x: target.left - bounds.left + target.width / 2,
      y: target.top - bounds.top + target.height / 2,
    });
  };

  return { hover, setHover, onHover, onLeave: () => setHover(null) };
}
