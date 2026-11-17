import { Select as SelectPrimitive } from 'radix-ui';
import * as React from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

function AkSelect({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function AkSelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function AkSelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function AkSelectTrigger({
  className,
  size = 'default',
  caretIcon = 'material-symbols:arrow-drop-down',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default';
  /** The icon at the end of the trigger; a drop-down triangle unless a design asks for another. */
  caretIcon?: IconName;
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        'flex w-fit items-center justify-between gap-2 rounded-sm border border-border-strong',
        'bg-transparent px-3 py-2 pr-1 text-base whitespace-nowrap text-foreground',
        'transition-[color,box-shadow] outline-none focus-visible:border-ring',
        'focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        'data-placeholder:text-muted-foreground data-[size=default]:h-8',
        'data-[size=sm]:h-7 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex',
        '*:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2',
        'dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_svg:not([class*='text-'])]:text-current",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        {/* The caret takes the trigger's own colour, as the label does. */}
        <AkIcon name={caretIcon} className="size-6 text-current" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

/*
  The list is a portal in the page but a child of the select in React's own tree, where
  an event still travels. What happens in it would otherwise reach whatever the select
  sits in: choosing an option inside a row that opens on a click would open that row too.
  The click and the keys therefore stop here, once the list has done what it does with them.
*/
function AkSelectContent({
  className,
  children,
  position = 'popper',
  align = 'start',
  sideOffset = 4,
  onClick,
  onKeyDown,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-28',
          'origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto',
          'rounded-sm border bg-popover font-sans text-popover-foreground shadow-md',
          'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
          'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          'data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0',
          'data-[state=open]:zoom-in-95',
          position === 'popper' &&
            `
              w-(--radix-select-trigger-width)
              data-[side=bottom]:translate-y-1
              data-[side=left]:-translate-x-1
              data-[side=right]:translate-x-1
              data-[side=top]:-translate-y-1
            `,
          className
        )}
        position={position}
        align={align}
        sideOffset={sideOffset}
        onClick={(event) => {
          onClick?.(event);
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          event.stopPropagation();
        }}
        {...props}
      >
        <AkSelectScrollUpButton />

        <SelectPrimitive.Viewport
          className={cn('p-1', position === 'popper' && 'w-full scroll-my-1')}
        >
          {children}
        </SelectPrimitive.Viewport>

        <AkSelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function AkSelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('px-2 py-1.5 text-xs text-muted-foreground', className)}
      {...props}
    />
  );
}

function AkSelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        `
          relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2
          text-base
        `,
        'outline-hidden select-none focus:bg-accent focus:text-accent-foreground',
        'data-disabled:pointer-events-none data-disabled:opacity-50',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_svg:not([class*='text-'])]:text-muted-foreground",
        '*:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2',
        className
      )}
      {...props}
    >
      <span
        data-slot="select-item-indicator"
        className="absolute right-2 flex size-3.5 items-center justify-center"
      >
        <SelectPrimitive.ItemIndicator>
          <AkIcon name="material-symbols:check" className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>

      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function AkSelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('pointer-events-none -mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  );
}

function AkSelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <AkIcon name="material-symbols:keyboard-arrow-up" className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function AkSelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <AkIcon name="material-symbols:keyboard-arrow-down" className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  AkSelect,
  AkSelectContent,
  AkSelectGroup,
  AkSelectItem,
  AkSelectLabel,
  AkSelectScrollDownButton,
  AkSelectScrollUpButton,
  AkSelectSeparator,
  AkSelectTrigger,
  AkSelectValue,
};
