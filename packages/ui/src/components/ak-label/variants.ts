import { cva } from 'class-variance-authority';

/*
  The label's own type size. irene sets a form control's label in body1, which
  is 14px against its 14px root, and keeps 12px for the smaller captions.
*/
export const akLabelVariants = cva(
  [
    'flex items-center gap-2 leading-none font-medium select-none',
    'group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50',
    'peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
  ],
  {
    variants: {
      size: {
        small: 'text-sm',
        medium: 'text-base',
      },
    },

    defaultVariants: { size: 'medium' },
  }
);
