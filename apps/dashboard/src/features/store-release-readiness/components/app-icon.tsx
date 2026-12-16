import { useState, type ComponentProps } from 'react';

import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { cn } from '@irene/ui/cn';

/** The box each size draws, with the size of the fallback letter inside it. */
const ICON_SIZE = {
  small: cn('size-10 text-lg'),
  medium: cn('size-11 text-xl'),
  large: cn('size-13.25 text-2xl'),
};

type AppIconProps = ComponentProps<'div'> & {
  src?: string;
  alt?: string;
  name?: string;
  fallbackName?: string;
  padding?: boolean;
  loading?: boolean;
  rounded?: boolean;
  size?: keyof typeof ICON_SIZE;
  role?: string;
  border?: boolean;
};

/**
 * The first letter of an app's name, standing in for an icon that is missing.
 *
 * @param name - The name to take the letter from; a trailing "- logo" is ignored.
 * @returns The letter in capitals, or a question mark for an empty name.
 */
const initialOf = (name: string) => {
  const cleaned = name.replace(/- logo$/i, '').trim();

  return cleaned ? cleaned.charAt(0).toUpperCase() : '?';
};

/**
 * An app's own icon, or the first letter of its name where there is no icon or
 * it fails to load.
 *
 * @param props.src - Where the icon is.
 * @param props.alt - The image's text, and the last name the letter is taken from.
 * @param props.name - The app's name, which the letter is taken from.
 * @param props.fallbackName - A name that takes precedence over `name` for the letter.
 * @param props.padding - Leaves space between the box and the icon. On by default.
 * @param props.loading - Shows a placeholder while the app is read.
 * @param props.rounded - Rounds the icon's corners.
 * @param props.size - small (40px, the default), medium (44px) or large (53px).
 * @param props.role - The image's role; `img` by default.
 * @param props.border - Draws a border around the box. On by default.
 */
export function AppIcon({
  src = '',
  alt = '',
  name,
  fallbackName,
  padding = true,
  loading = false,
  rounded = false,
  size = 'small',
  role = 'img',
  border = true,
  className,
  ...props
}: Readonly<AppIconProps>) {
  const [hasFailed, setHasFailed] = useState(false);

  /* With no name to take a letter from, the image is drawn even without a source. */
  const showsImage = !hasFailed && (Boolean(src) || !(name || fallbackName || alt));

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center',
        ICON_SIZE[size],
        padding && 'p-1.75',
        border && 'rounded-xs border border-border',
        className
      )}
      data-test-app-logo-container
      {...props}
    >
      {loading && (
        <AkSkeleton variant="rectangular" width="100px" height="100%" data-test-app-logo-skeleton />
      )}

      {!loading && showsImage && (
        <img
          src={src || undefined}
          alt={alt}
          role={role}
          onError={() => setHasFailed(true)}
          className={cn('size-full overflow-hidden object-contain', rounded && 'rounded-sm')}
          data-test-app-logo-img
        />
      )}

      {!loading && !showsImage && (
        <div
          className="
            flex size-full items-center justify-center rounded-sm bg-black leading-none font-bold
            text-white uppercase select-none
          "
          data-test-app-logo-fallback
        >
          {initialOf(fallbackName || name || alt)}
        </div>
      )}
    </div>
  );
}
