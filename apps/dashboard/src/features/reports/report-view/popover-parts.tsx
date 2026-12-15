import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@irene/ui/cn';

/**
 * The top of a report popover: its title on the left and its small actions on the right.
 *
 * @param props.title - What the popover is for.
 * @param props.children - The actions, such as Reset.
 */
export function PopoverHeader({
  title,
  children,
}: Readonly<{ title: string; children?: ReactNode }>) {
  return (
    <div className="flex items-center justify-between border-b border-divider-strong px-3.5 py-2.25">
      <h6 className="m-0 text-base leading-5 font-semibold whitespace-nowrap text-foreground">
        {title}
      </h6>

      {children && <div className="flex items-center">{children}</div>}
    </div>
  );
}

/** A quiet text button in a popover header, such as Reset or Clear all. */
export function PopoverLinkButton({ className, ...props }: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        `
          inline-flex items-center gap-1.25 rounded-sm px-2 py-1 text-base whitespace-nowrap
          text-neutral-700
          hover:bg-neutral-100
          focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
          disabled:cursor-not-allowed disabled:opacity-40
        `,
        className
      )}
      {...props}
    />
  );
}
