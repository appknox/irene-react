/* The least the typing input needs: its 2ch minimum and its padding. */
const INPUT_MIN_WIDTH = 18;
const CHIP_GAP = 4;

/**
 * How many chips fit on the one line the field has: as many as leave room for
 * the typing input, and, when some are folded, for the "+N" chip too.
 *
 * @param widths - Each chip's rendered width, in order.
 * @param available - The width the line has for chips and the input.
 * @param overflowWidth - The rendered width of the "+N" chip.
 * @returns How many chips to show.
 */
export function countFittingChips(
  widths: number[],
  available: number,
  overflowWidth: number
): number {
  if (available <= 0) {
    /* No layout to measure against, so nothing is folded. */
    return widths.length;
  }

  /* Each chip is followed by a gap, whether it is followed by another chip, the "+N" chip or the input. */
  const widthOf = (count: number) =>
    widths.slice(0, count).reduce((sum, width) => sum + width + CHIP_GAP, 0);

  if (widthOf(widths.length) + INPUT_MIN_WIDTH <= available) {
    return widths.length;
  }

  let count = widths.length - 1;

  while (count > 0 && widthOf(count) + overflowWidth + CHIP_GAP + INPUT_MIN_WIDTH > available) {
    count -= 1;
  }

  return count;
}
