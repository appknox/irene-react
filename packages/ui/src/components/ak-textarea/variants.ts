import { cva } from 'class-variance-authority';

/**
 * A field for several lines of text.
 *
 * `variant` decides whether it draws its own box: `outlined` is the text
 * field's sibling, with its border, padding and focus ring; `plain` draws
 * nothing, for a field that sits inside a frame the screen draws around it,
 * such as a message composer. `autosize` grows the field with what is typed
 * instead of letting it be dragged taller.
 */
export const akTextareaVariants = cva(
  [
    'w-full max-w-full text-base outline-none',
    'selection:bg-primary selection:text-primary-foreground',
    'placeholder:text-base placeholder:text-muted-foreground',
  ],
  {
    variants: {
      variant: {
        outlined: [
          'rounded-sm border border-input bg-transparent p-2.75',
          'shadow-xs transition-[color,box-shadow]',
          'disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-neutral-100',
          'disabled:bg-neutral-100 disabled:text-foreground',
          /* Read rather than written: tinted as a closed field, but still selectable and resizable. */
          'read-only:bg-neutral-100 read-only:text-foreground',
          'dark:bg-input/30',
          `
            focus-visible:border-border-strong focus-visible:ring-[3px]
            focus-visible:ring-border-strong/40
          `,
          'aria-invalid:border-danger aria-invalid:ring-danger/20',
        ],
        plain: 'border-0 bg-transparent p-0 disabled:cursor-not-allowed',
      },

      autosize: {
        true: 'field-sizing-content resize-none',
        false: 'resize-y',
      },
    },

    defaultVariants: {
      variant: 'outlined',
      autosize: false,
    },
  }
);
