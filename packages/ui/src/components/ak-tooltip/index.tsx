import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { Fragment, type ComponentProps, type ReactNode } from 'react';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@irene/ui/cn';

import { akTooltipVariants } from './variants';

/* The content's own `title` attribute is dropped: this one is what it holds, markup and all. */
type AkTooltipProps = Omit<ComponentProps<typeof TooltipPrimitive.Content>, 'title'> &
  VariantProps<typeof akTooltipVariants> & {
    title: ReactNode;
    children: ReactNode;
    disabled?: boolean;
    arrow?: boolean;
    delayDuration?: number;
  };

/**
 * Names the element it wraps, for a control that shows no label of its own.
 *
 * The child is the trigger, so the tooltip wraps rather than takes a ref. A
 * disabled tooltip renders the child alone: a collapsed navigation needs the
 * label, an expanded one already shows it, and the same markup serves both.
 *
 * @param props.title - What the trigger is.
 * @param props.children - The trigger. One element, which receives the handlers.
 * @param props.disabled - Renders the child without a tooltip.
 * @param props.color - Which surface it is drawn on.
 * @param props.arrow - Draws a pointer at the trigger.
 * @param props.arrowPadding - How close to a corner that pointer may be drawn.
 * @param props.delayDuration - How long the pointer rests before it opens.
 */
function AkTooltip({
  title,
  children,
  disabled = false,
  color,
  arrow = false,
  delayDuration = 0,
  className,
  sideOffset = 6,
  arrowPadding = 8,
  onClick,
  ...props
}: AkTooltipProps) {
  if (disabled) {
    return <Fragment>{children}</Fragment>;
  }

  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger
          asChild
          data-slot="tooltip-trigger"
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </TooltipPrimitive.Trigger>

        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            data-slot="tooltip"
            sideOffset={sideOffset}
            arrowPadding={arrowPadding}
            className={cn(akTooltipVariants({ color }), className)}
            onClick={(event) => {
              onClick?.(event);
              event.stopPropagation();
            }}
            {...props}
          >
            {title}

            {arrow && (
              <TooltipPrimitive.Arrow asChild width={14} height={7} data-slot="tooltip-arrow">
                <div className="relative -mt-px h-1.75 w-3.5 overflow-hidden">
                  <div
                    className={cn(
                      'absolute top-0 left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45',
                      color === 'light'
                        ? 'border border-border bg-background'
                        : 'bg-background-inverse'
                    )}
                  />
                </div>
              </TooltipPrimitive.Arrow>
            )}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

export { AkTooltip };
