import { type VariantProps } from 'class-variance-authority';
import { type ComponentProps } from 'react';

import { akSkeletonVariants } from '@irene/ui/ak-skeleton/variants';
import { cn } from '@irene/ui/cn';

/** Props for the `AkSkeleton` component. */
type AkSkeletonProps = ComponentProps<'span'> &
  VariantProps<typeof akSkeletonVariants> & {
    width?: string;
    height?: string;
  };

/**
 * Stands in for content that has not arrived, keeping the layout still.
 *
 * Hidden from screen readers: the surrounding region should say what is
 * loading, rather than every placeholder announcing itself.
 *
 * @param props.variant - rounded for text and fields, circular for avatars, rectangular for images.
 * @param props.width - Any CSS width, for a size no utility class spells. Left
 * unset, the placeholder fills its container and `w-*` sizes it.
 * @param props.height - Any CSS height. Left unset, `h-*` sizes it.
 */
function AkSkeleton({ className, variant, width, height, style, ...props }: AkSkeletonProps) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden
      className={cn(akSkeletonVariants({ variant }), className)}
      /* Only what the caller actually gave: an unset size is left to the classes. */
      style={{
        ...(width !== undefined && { width }),
        ...(height !== undefined && { height }),
        ...style,
      }}
      {...props}
    />
  );
}

export { AkSkeleton };
