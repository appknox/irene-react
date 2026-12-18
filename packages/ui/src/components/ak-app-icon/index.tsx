import { useState, type ComponentProps } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

/** The corner the icon and its placeholder are cut to. */
type AkAppIconShape = 'square' | 'round';

const SHAPE_CLASS: Record<AkAppIconShape, string> = {
  square: 'rounded-xs',
  round: 'rounded-full',
};

interface AkAppIconProps extends Omit<ComponentProps<'img'>, 'src' | 'alt'> {
  src: string;
  alt: string;
  shape?: AkAppIconShape;
  placeholderIcon?: ComponentProps<typeof AkIcon>['name'];
  placeholderClassName?: string;
}

/**
 * An app's icon, falling back to a placeholder mark where the app has none or
 * the image fails to load.
 *
 * The listings, the headers and the panels all draw the same icon, so the
 * fallback is written once here rather than at each of them. The placeholder
 * carries the class name the image would have, so a caller sizes and borders
 * both by passing one `className`.
 *
 * @param props.src - The icon's URL; empty draws the placeholder.
 * @param props.alt - The accessible name; empty marks the icon decorative, for a row whose title already names the app.
 * @param props.shape - Square by default, as a store icon is drawn; round where the design calls for it.
 * @param props.className - The size and any border, applied to the image and the placeholder alike.
 * @param props.placeholderIcon - The mark drawn in place of a missing icon.
 * @param props.placeholderClassName - Applied to the placeholder alone, for padding the image does not want.
 */
export function AkAppIcon({
  src,
  alt,
  shape = 'square',
  className,
  placeholderIcon = 'hugeicons:image-03',
  placeholderClassName,
  ...props
}: Readonly<AkAppIconProps>) {
  /* Keyed to the URL that failed, so a new src gets another attempt. */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src === '' || failedSrc === src) {
    return (
      <span
        aria-hidden={alt === '' ? true : undefined}
        className={cn(
          'flex shrink-0 items-center justify-center bg-background-subtle',
          SHAPE_CLASS[shape],
          className,
          placeholderClassName
        )}
        data-slot="app-icon-placeholder"
        data-test-ak-app-icon-placeholder
      >
        <AkIcon name={placeholderIcon} className="text-foreground-muted" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn('shrink-0 object-contain', SHAPE_CLASS[shape], className)}
      onError={() => setFailedSrc(src)}
      data-slot="app-icon"
      data-test-ak-app-icon
      {...props}
    />
  );
}
