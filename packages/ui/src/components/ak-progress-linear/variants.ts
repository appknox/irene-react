import { cva } from 'class-variance-authority';

/*
  The bar and its track. A `<progress>` paints both itself, so the bar's colour
  reaches the element's own parts through a custom property the stylesheet
  reads, while the track is an ordinary background.
*/
export const akProgressLinearVariants = cva('h-1.25 w-full rounded-full', {
  variants: {
    color: {
      primary: 'bg-primary/15 [--ak-progress-bar-color:var(--color-primary)]',
      success: 'bg-success/15 [--ak-progress-bar-color:var(--color-success)]',
      error: 'bg-danger/15 [--ak-progress-bar-color:var(--color-danger)]',
    },
  },

  defaultVariants: { color: 'primary' },
});
