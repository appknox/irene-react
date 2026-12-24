import { Fragment, type ComponentProps } from 'react';

import { AkDivider } from '@irene/ui/ak-divider';
import { cn } from '@irene/ui/cn';

/**
 * The bordered card a StoreKnox drawer holds its content in, inset from the panel's edges.
 *
 * @param props.className - Added to the card's own classes; sets the width where it differs.
 */
export function SkDrawerCard({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sk-drawer-card"
      className={cn('m-5.25 w-160 max-w-full rounded-xs border border-border', className)}
      {...props}
    />
  );
}

/**
 * What the card is about, above its actions.
 *
 * @param props.className - Added to the body's own classes.
 */
export function SkDrawerBody({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sk-drawer-body"
      className={cn('flex flex-col px-5.25 py-4', className)}
      {...props}
    />
  );
}

/**
 * The card's controls, divided off the body and lifted above it.
 *
 * @param props.className - Added to the row's own classes.
 */
export function SkDrawerActions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <Fragment>
      <AkDivider color="dark" />

      <div
        data-slot="sk-drawer-actions"
        className={cn('flex items-center gap-4 bg-background p-3.5 shadow-4', className)}
        {...props}
      />
    </Fragment>
  );
}
