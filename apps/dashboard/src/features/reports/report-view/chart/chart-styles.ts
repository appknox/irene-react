/** Tick and category labels, as the design sets them. */
export const TICK_TEXT = { fontSize: 13, fill: '#8a8a8a' } as const;
export const CATEGORY_TEXT = { fontSize: 14, fill: '#171717' } as const;

/** The widest a category label's character runs in the app's Open Sans at 14px, for cutting labels to fit. */
export const CATEGORY_CHAR_WIDTH = 8.5;

/** The bars grow and the values fade in, unless the reader asks for less motion. */
export const ANIMATIONS = `@keyframes rc-grow-h{from{transform:scaleX(0)}}@keyframes rc-grow-v{from{transform:scaleY(0)}}@keyframes rc-fade{from{opacity:0}}
.rc-h{transform-box:fill-box;transform-origin:0 50%;animation:rc-grow-h 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-v{transform-box:fill-box;transform-origin:50% 100%;animation:rc-grow-v 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-fade{animation:rc-fade 300ms ease-out backwards}
@media (prefers-reduced-motion:reduce){.rc-h,.rc-v,.rc-fade{animation:none}}`;

/** The cell's shade, 0 to 1, between the smallest value and the largest. */
export const heatShade = (value: number, min: number, max: number) =>
  max > min ? (value - min) / (max - min) : 1;
