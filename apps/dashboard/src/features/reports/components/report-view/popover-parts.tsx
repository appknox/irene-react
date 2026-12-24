import type { ComponentProps, ReactNode } from 'react';

import { AkButton } from '@irene/ui/ak-button';
import { AkPopoverContent } from '@irene/ui/ak-popover';
import { cn } from '@irene/ui/cn';

/**
 * The panel of the report's popovers (Selected columns, Advanced filters, a
 * chart's series), as the design draws them: a floating card with no padding
 * of its own, a column of header, body and footer, and never taller or wider
 * than the room the viewport leaves it.
 *
 * @param props.className - Classes for the panel, such as its width.
 */
export function ReportPopoverContent({
  className,
  ...props
}: Readonly<ComponentProps<typeof AkPopoverContent>>) {
  return (
    <AkPopoverContent
      className={cn(
        `
          flex max-h-[min(calc(100vh-16px),var(--radix-popover-content-available-height))]
          max-w-[calc(100vw-16px)]
        `,
        'flex-col overflow-hidden border-border bg-background p-0 shadow-24',
        className
      )}
      {...props}
    />
  );
}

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
export function PopoverLinkButton({ className, ...props }: ComponentProps<typeof AkButton>) {
  return (
    <AkButton
      variant="text"
      color="neutral"
      className={cn(
        `
          h-auto gap-1.25 rounded-sm px-2 py-1 text-base font-normal text-neutral-700
          has-[>svg]:px-2
          hover:bg-neutral-100 hover:no-underline
          focus-visible:no-underline
          disabled:not-data-loading:text-neutral-700
          disabled:opacity-40
        `,
        className
      )}
      {...props}
    />
  );
}
