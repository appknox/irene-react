import type { ComponentProps } from 'react';

import { cn } from '@irene/ui/cn';
import { SkPlatformLabel } from '@/features/storeknox/components/sk-platform-label';
import { SkStoreLabel } from '@/features/storeknox/components/sk-store-label';

/**
 * The strip under a details header that holds the app's chips.
 *
 * @param props.className - Added to the strip's own classes.
 */
export function SkChipStrip({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex w-full gap-2 border border-t-0 border-border bg-background px-4 py-2',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * One chip in the strip: an icon and its label on a grey pill.
 *
 * @param props.className - Added to the chip's own classes.
 */
export function SkChip({ className, children, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'flex items-center gap-1.75 rounded-full bg-neutral-100 px-2.5 py-1.25',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * The chip naming the app's platform.
 *
 * @param props.android - Whether the platform is Android; otherwise iOS.
 */
export function SkPlatformChip({ android }: Readonly<{ android: boolean }>) {
  return (
    <SkChip data-test-sk-details-platform={android ? 'android' : 'ios'}>
      <SkPlatformLabel android={android} />
    </SkChip>
  );
}

/**
 * The chip naming the store the app is listed in.
 *
 * @param props.android - Whether the app is an Android app; otherwise iOS.
 */
export function SkStoreChip({ android }: Readonly<{ android: boolean }>) {
  return (
    <SkChip data-test-sk-details-store={android ? 'playstore' : 'appstore'}>
      <SkStoreLabel android={android} />
    </SkChip>
  );
}
