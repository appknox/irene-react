import { Icon } from '@iconify/react';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

import '@irene/ui/icons/register';

import { AK_ICON_SIZES, akIconVariants } from './variants';

// Looked up through a wider type so a CSS length passes straight through.
const NAMED_SIZES: Record<string, string> = AK_ICON_SIZES;

type AkIconProps = Omit<React.ComponentProps<typeof Icon>, 'icon' | 'color'> &
  VariantProps<typeof akIconVariants> & {
    name: IconName;
    size?: keyof typeof AK_ICON_SIZES | (string & {});
  };

/**
 * Renders an icon from the bundled Iconify sets.
 *
 * @param props.name - Which icon to draw.
 * @param props.size - One of the design system's two sizes, or any CSS length. Follows the surrounding text by default.
 * @param props.color - The role the icon's colour plays, inherited from its surroundings by default.
 */
function AkIcon({ name, size = '1em', color, className, ...props }: AkIconProps) {
  const cssLength = NAMED_SIZES[size] ?? size;

  return (
    <Icon
      icon={name}
      width={cssLength}
      height={cssLength}
      className={cn(akIconVariants({ color }), className)}
      aria-hidden
      {...props}
    />
  );
}

export { AkIcon };
export type { AkIconProps };
