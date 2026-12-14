import { Label as LabelPrimitive } from 'radix-ui';
import * as React from 'react';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@irene/ui/cn';

import { akLabelVariants } from './variants';

type AkLabelProps = React.ComponentProps<typeof LabelPrimitive.Root> &
  VariantProps<typeof akLabelVariants>;

/**
 * The name of the control it points at.
 *
 * @param props.size - The type size, 14px by default and 12px where a caption asks for it.
 * @param props.className - Classes for the label.
 */
function AkLabel({ className, size = 'medium', ...props }: AkLabelProps) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      data-size={size}
      className={cn(akLabelVariants({ size }), className)}
      {...props}
    />
  );
}

export { AkLabel };
