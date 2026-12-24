import { useLayoutEffect, useState, type RefObject } from 'react';
import { countFittingChips } from '@/features/reports/utils/report-view/chips-layout';

/**
 * Tells how many chips fit on a chips field's line, again whenever the values
 * or the width change. The chips are measured in a copy that is never seen,
 * whose last child is a sample "+N" chip.
 *
 * @param valueCount - How many values the field holds.
 * @param lineRef - The line the chips and the input share.
 * @param measureRef - The unseen copy of the chips, the "+N" sample last.
 * @returns How many chips to show; the rest fold into "+N".
 */
export function useFittingChips(
  valueCount: number,
  lineRef: RefObject<HTMLDivElement | null>,
  measureRef: RefObject<HTMLDivElement | null>
) {
  const [fitting, setFitting] = useState(valueCount);

  useLayoutEffect(() => {
    const line = lineRef.current;
    const measure = measureRef.current;

    if (!line || !measure) {
      return;
    }

    const update = () => {
      const widths = [...measure.children].map((chip) =>
        chip instanceof HTMLElement ? chip.offsetWidth : 0
      );

      const overflowWidth = widths.pop() ?? 0;

      setFitting(countFittingChips(widths, line.clientWidth, overflowWidth));
    };

    update();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(update);

    observer.observe(line);

    return () => observer.disconnect();
  }, [valueCount, lineRef, measureRef]);

  return Math.min(fitting, valueCount);
}
