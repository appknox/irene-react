import { cva } from 'class-variance-authority';

/**
 * The summary bar, which is what the accordion is seen as while it is shut.
 *
 * Square, as irene draws it, and bordered on every variant but the light one,
 * which stands on a shadow instead.
 */
export const akAccordionTriggerVariants = cva(
  `
    group/accordion flex w-full cursor-pointer items-center justify-between px-5 py-2.75 text-left
    outline-none
    focus-visible:ring-3 focus-visible:ring-ring/50
    disabled:cursor-not-allowed
  `,
  {
    variants: {
      variant: {
        primary: 'border border-primary/10 bg-primary/10 text-primary',
        secondary: 'border border-border bg-background-subtle text-foreground',
        light: 'bg-background text-foreground shadow-12',
      },

      /* A disabled bar is drawn as the secondary one whatever variant it was given. */
      disabled: { true: 'border border-border bg-background-subtle text-foreground-muted' },
    },

    defaultVariants: { variant: 'secondary' },
  }
);
