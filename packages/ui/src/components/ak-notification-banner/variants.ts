import { cva } from 'class-variance-authority';

/*
  The icon block at the banner's leading edge. The background encodes severity,
  and the icon takes whichever of black or white meets contrast against it.
*/
export const akNotificationBannerIconVariants = cva('flex items-center px-4 py-2.5', {
  variants: {
    color: {
      error: 'bg-danger text-white',
      success: 'bg-success text-white',
      warning: 'bg-warning text-black',
    },
  },
  defaultVariants: {
    color: 'error',
  },
});
