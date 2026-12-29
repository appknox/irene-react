import { cva } from 'class-variance-authority';

/*
  The icon's colour, named for the role it plays rather than the colour it is.
  The names are the ones `AkTypography` takes, so an icon beside a piece of text
  is asked for in the same words.
*/
export const akIconVariants = cva('inline-block shrink-0 align-[-0.125em]', {
  variants: {
    color: {
      inherit: 'text-inherit',
      textPrimary: 'text-foreground',
      textSecondary: 'text-foreground-muted',
      primary: 'text-primary',
      secondary: 'text-secondary',
      success: 'text-success',
      error: 'text-danger',
      warn: 'text-warning-strong',
      info: 'text-info',
    },
  },

  defaultVariants: { color: 'inherit' },
});

/*
  The two sizes the design system names. Both are in `rem` so an icon keeps its
  size wherever it is placed, rather than following the text it sits beside; on
  this application's 14px root they are 15.75px and 21px.
*/
export const AK_ICON_SIZES = { small: '1.125rem', medium: '1.5rem' } as const;
