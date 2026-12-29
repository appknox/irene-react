import { Children, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { AkFilterDropdownContext, useAkFilterDropdown } from '@irene/ui/ak-filter-dropdown/context';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

export { AkFilterDropdownSearch } from './search';

interface AkFilterDropdownProps {
  value?: string;
  onValueChange?: (value: string) => void;
  closeOnSelect?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onOpen?: () => void;
  testId?: string;
  children: ReactNode;
}

/**
 * A filter control: a trigger that reads what is chosen, over a panel the
 * caller composes from this component's parts.
 *
 * Values are carried as text, as a radio group carries them. `AkFilterSelect`
 * wraps this for the common case of a plain list of options and keeps the
 * caller's own value type.
 *
 * @param props.value - Which value is chosen.
 * @param props.onValueChange - Called with the value chosen.
 * @param props.closeOnSelect - Whether choosing closes the panel. True by default.
 * @param props.open - Whether the panel is open, for a caller that holds that state.
 * @param props.onOpenChange - Called as the panel opens and closes.
 * @param props.onOpen - Called as the panel opens, for a caller that fetches its options then.
 * @param props.testId - Names the trigger and the panel's controls for the tests.
 * @param props.children - The trigger and the content.
 */
function AkFilterDropdown({
  value,
  onValueChange,
  closeOnSelect = true,
  open,
  onOpenChange,
  onOpen,
  testId,
  children,
}: Readonly<AkFilterDropdownProps>) {
  const [ownOpen, setOwnOpen] = useState(false);
  const isOpen = open ?? ownOpen;

  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);

    if (next) {
      onOpen?.();
    }
  };

  const choose = (next: string) => {
    if (closeOnSelect) {
      setOpen(false);
    }

    onValueChange?.(next);
  };

  return (
    <AkFilterDropdownContext value={{ value, choose, close: () => setOpen(false), testId }}>
      <AkPopover open={isOpen} onOpenChange={setOpen}>
        {children}
      </AkPopover>
    </AkFilterDropdownContext>
  );
}

interface AkFilterDropdownTriggerProps extends ComponentProps<typeof AkPopoverTrigger> {
  label: string;
  display?: ReactNode;
  icon?: IconName;
  showLabel?: boolean;
}

/**
 * What opens the panel, reading the label and the choice.
 *
 * The panel is not mounted while it is closed, so the chosen option's text
 * cannot be read from it. The caller passes that text as `display`.
 *
 * @param props.label - What is being chosen, read before the choice.
 * @param props.display - What the trigger reads as the choice.
 * @param props.icon - The mark on the trigger, which says what kind of control it is.
 * @param props.showLabel - Whether the trigger reads the label as well as the choice.
 */
function AkFilterDropdownTrigger({
  label,
  display,
  icon = 'material-symbols:filter-list',
  showLabel = true,
  className,
  ...props
}: Readonly<AkFilterDropdownTriggerProps>) {
  const { testId } = useAkFilterDropdown();

  return (
    <AkPopoverTrigger
      className={cn(
        `
          flex h-8 items-center gap-1 rounded-xs border border-border px-2
          hover:border-border-strong
        `,
        className
      )}
      data-slot="filter-dropdown-trigger"
      data-test-ak-filter-dropdown={testId}
      {...props}
    >
      <div className="flex items-center gap-1.75">
        <AkIcon name={icon} className="size-4 text-primary" />

        {/* Hidden from the eye rather than dropped, so the trigger is still named for a screen reader. */}
        <AkTypography tag="span" className={cn('text-sm', !showLabel && 'sr-only')}>
          {`${label} -`}
        </AkTypography>
      </div>

      <AkTypography tag="span" fontWeight="medium" className="text-sm">
        {display}
      </AkTypography>
    </AkPopoverTrigger>
  );
}

/**
 * The panel the parts are drawn in.
 *
 * @param props.align - Which edge of the trigger the panel is aligned to.
 * @param props.sideOffset - How far the panel sits from the trigger.
 */
function AkFilterDropdownContent({
  className,
  align = 'start',
  sideOffset = 4,
  ...props
}: Readonly<ComponentProps<typeof AkPopoverContent>>) {
  const { testId } = useAkFilterDropdown();

  return (
    <AkPopoverContent
      align={align}
      sideOffset={sideOffset}
      className={cn('w-max min-w-max rounded-xs border-0 p-0 shadow-2', className)}
      data-slot="filter-dropdown-content"
      data-test-ak-filter-dropdown-panel={testId}
      {...props}
    />
  );
}

/** What names the panel, drawn above everything else in it. */
function AkFilterDropdownHeading({
  className,
  ...props
}: Readonly<ComponentProps<typeof AkTypography>>) {
  return (
    <AkTypography
      variant="subtitle1"
      className={cn('flex h-8.75 items-center border-b border-divider pl-3.5', className)}
      data-slot="filter-dropdown-heading"
      {...props}
    />
  );
}

interface AkFilterDropdownListProps {
  label?: string;
  emptyMessage?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/**
 * The choices, as a radio group. Where it holds none, the empty message is
 * drawn in its place.
 *
 * @param props.label - Names the group for assistive technology.
 * @param props.emptyMessage - Drawn in place of the list while it holds no items.
 * @param props.className - Applied to the list.
 * @param props.children - The items.
 */
function AkFilterDropdownList({
  label,
  emptyMessage,
  className,
  children,
}: Readonly<AkFilterDropdownListProps>) {
  const { value, choose } = useAkFilterDropdown();

  if (Children.count(children) === 0) {
    return (
      <AkTypography variant="body2" className="px-4 py-3" data-test-ak-filter-dropdown-empty>
        {emptyMessage}
      </AkTypography>
    );
  }

  return (
    <AkRadioGroup
      className={cn('max-h-75 flex-col flex-nowrap items-stretch gap-0 overflow-y-auto', className)}
      aria-label={label}
      value={value ?? ''}
      onValueChange={choose}
      data-slot="filter-dropdown-list"
    >
      {children}
    </AkRadioGroup>
  );
}

interface AkFilterDropdownItemProps {
  value: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * One choice in the list.
 *
 * @param props.value - What choosing this item hands back.
 * @param props.disabled - Reads as unavailable and takes no choice.
 * @param props.className - Applied to the row.
 * @param props.children - What the row reads; the radio is drawn before it.
 */
function AkFilterDropdownItem({
  value,
  disabled,
  className,
  children,
}: Readonly<AkFilterDropdownItemProps>) {
  const { value: chosen } = useAkFilterDropdown();
  const isSelected = chosen === value;
  const row = useRef<HTMLLabelElement>(null);

  useEffect(() => {
    if (isSelected) {
      row.current?.scrollIntoView({ block: 'center' });
    }
  }, [isSelected]);

  return (
    <label
      ref={row}
      className={cn(
        'flex items-center gap-1.75 px-2.5 py-1.75',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-hover-light',
        /* The chosen option opens highlighted, which is how the filter marks it. */
        isSelected && 'bg-hover-light',
        className
      )}
      data-slot="filter-dropdown-item"
      data-test-ak-filter-dropdown-option={value}
    >
      <AkRadio value={value} disabled={disabled} />

      <AkTypography tag="span">{children}</AkTypography>
    </label>
  );
}

/** What sits under the list, for actions such as clearing the filter. */
function AkFilterDropdownFooter({ className, ...props }: Readonly<ComponentProps<'div'>>) {
  return (
    <div
      className={cn('border-t border-divider p-2', className)}
      data-slot="filter-dropdown-footer"
      {...props}
    />
  );
}

export {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownFooter,
  AkFilterDropdownHeading,
  AkFilterDropdownItem,
  AkFilterDropdownList,
  AkFilterDropdownTrigger,
};
