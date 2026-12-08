/** Tick and category labels, as the design sets them. */
export const TICK_TEXT = { fontSize: 12, fill: 'var(--color-foreground-muted)' } as const;
export const CATEGORY_TEXT = { fontSize: 13, fill: 'var(--color-foreground)' } as const;

/** The widest a category label's character runs in the app's Open Sans at 14px, for cutting labels to fit. */
export const CATEGORY_CHAR_WIDTH = 8;

/** The bars grow and the values fade in, unless the reader asks for less motion. */
export const ANIMATIONS = `@keyframes rc-grow-h{from{transform:scaleX(0)}}@keyframes rc-grow-v{from{transform:scaleY(0)}}@keyframes rc-fade{from{opacity:0}}
.rc-h{transform-box:fill-box;transform-origin:0 50%;animation:rc-grow-h 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-v{transform-box:fill-box;transform-origin:50% 100%;animation:rc-grow-v 620ms cubic-bezier(.22,1,.36,1) backwards}
.rc-fade{animation:rc-fade 300ms ease-out backwards}
@media (prefers-reduced-motion:reduce){.rc-h,.rc-v,.rc-fade{animation:none}}`;

/**
 * The heatmap's ramp, light to dark: the token each step is drawn in, and whether a value
 * written on it reads dark. The ink follows the step's luminance (a test checks it against theme.css),
 * since a variable's colour cannot be measured here.
 */
export const HEAT_STEPS = [
  { color: 'var(--color-seq-2)', dark: true },
  { color: 'var(--color-seq-3)', dark: true },
  { color: 'var(--color-seq-4)', dark: true },
  { color: 'var(--color-seq-5)', dark: true },
  { color: 'var(--color-seq-6)', dark: false },
  { color: 'var(--color-seq-7)', dark: false },
  { color: 'var(--color-seq-8)', dark: false },
] as const;

/**
 * The ramp step a value takes, 0 to 6, from the lightest to the darkest, of the largest value;
 * null for zero, which is left blank.
 */
export const heatStep = (value: number, max: number) =>
  value > 0 && max > 0
    ? Math.min(HEAT_STEPS.length - 1, Math.floor((value / max) * HEAT_STEPS.length))
    : null;
