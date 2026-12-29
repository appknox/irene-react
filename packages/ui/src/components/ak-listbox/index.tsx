import { useId, useState, type ComponentProps } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { cn } from '@irene/ui/cn';

import { AkListboxRows } from './rows';

/** One choice: what it hands back, and what it reads as. */
interface AkListboxOption {
  value: string;
  label: string;
}

type AkListboxProps = Omit<ComponentProps<'button'>, 'value' | 'onChange'> & {
  options: AkListboxOption[];
  value?: string | null;
  placeholder?: string;
  listLabel?: string;
  onValueChange?: (value: string) => void;
};

/**
 * A single choice from a list, drawn as plain rows.
 *
 * It reads and behaves as `AkSelect` does, and is for the lists `AkSelect`
 * cannot carry: its rows are virtualized, so the panel opens in the same time
 * whether it holds ten options or several thousand. A short list belongs in
 * `AkSelect`, which carries a native control with it and so is what a form
 * should hold.
 *
 * The rows take the keys a listbox takes: the arrows and Home and End move
 * between them, Enter and Space choose, Escape closes, and typing letters
 * jumps to the option they name.
 *
 * @param props.options - The choices, in the order they are drawn.
 * @param props.value - Which option is chosen.
 * @param props.placeholder - What the trigger reads before a choice is made.
 * @param props.listLabel - Names the list for assistive technology.
 * @param props.onValueChange - Called with the value chosen.
 */
function AkListbox({
  options,
  value,
  placeholder,
  listLabel,
  onValueChange,
  className,
  disabled,
  ...props
}: Readonly<AkListboxProps>) {
  const listId = useId();
  const chosenIndex = options.findIndex((option) => option.value === value);

  const [isOpen, setIsOpen] = useState(false);

  // Hands back the option at that row and closes the panel.
  const chooseOption = (index: number) => {
    const option = options[index];

    if (option !== undefined) {
      onValueChange?.(option.value);
      setIsOpen(false);
    }
  };

  /*
    The panel holds the focus while it is open, which also keeps it open inside
    a drawer: a drawer traps focus, and a panel that cannot take the focus is
    dismissed the moment it opens.
  */
  return (
    <AkPopover open={isOpen} onOpenChange={setIsOpen} modal>
      <AkPopoverTrigger
        role="combobox"
        aria-controls={listId}
        aria-haspopup="listbox"
        data-placeholder={value === null || value === undefined ? '' : undefined}
        disabled={disabled}
        className={cn(
          `
            flex h-8 w-fit items-center justify-between gap-2 rounded-sm border border-border-strong
            bg-transparent px-3 py-2 pr-1 text-base whitespace-nowrap text-foreground
          `,
          'transition-[color,box-shadow] outline-none focus-visible:border-ring',
          'focus-visible:ring-[3px] focus-visible:ring-ring/50',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'data-placeholder:text-muted-foreground',
          '*:data-[slot=listbox-value]:flex *:data-[slot=listbox-value]:items-center',
          '*:data-[slot=listbox-value]:gap-2',
          'dark:bg-input/30 dark:hover:bg-input/50',
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          "[&_svg:not([class*='text-'])]:text-current",
          className
        )}
        {...props}
      >
        {/* A name too long for the trigger is cut, which the list reads in full. */}
        <span data-slot="listbox-value" className="min-w-0 flex-1 truncate text-left">
          {options[chosenIndex]?.label ?? placeholder}
        </span>

        {/* The caret takes the trigger's own colour, as the label does. */}
        <AkIcon
          name="material-symbols:arrow-drop-down"
          data-slot="listbox-icon"
          className="size-6 shrink-0 text-current"
        />
      </AkPopoverTrigger>

      {/* The panel the select draws: its border, its shading and its padding. */}
      <AkPopoverContent
        sideOffset={4}
        className={cn(
          'relative z-50 min-w-28 w-(--radix-popover-trigger-width) p-1',
          'overflow-x-hidden overflow-y-auto rounded-sm border bg-popover font-sans',
          'text-popover-foreground shadow-md'
        )}
      >
        <AkListboxRows
          options={options}
          chosenIndex={chosenIndex}
          listId={listId}
          label={listLabel}
          onChoose={chooseOption}
        />
      </AkPopoverContent>
    </AkPopover>
  );
}

export { AkListbox };
export type { AkListboxOption, AkListboxProps };
