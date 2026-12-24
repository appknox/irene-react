import { useLayoutEffect, useRef, type RefObject } from 'react';

import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { cn } from '@irene/ui/cn';

import type { ChipChoice } from './chips-field';

interface ChipsOptionsProps {
  id: string;
  label: string;
  options: ChipChoice[];
  values: string[];
  active: number;
  boxRef: RefObject<HTMLDivElement | null>;
  onToggle: (value: string) => void;
}

/**
 * The list under a chips field with choices: every option with a checkbox,
 * ticked when the field holds it, the active one tinted for the keyboard.
 *
 * It is fixed to the field's lower edge, so a scrolling panel around the field
 * does not clip it. A panel that is itself transformed becomes the reference
 * for fixed positions, so where the list lands is measured and the difference
 * taken out.
 *
 * @param props.id - The listbox's id, which the field's input controls.
 * @param props.label - The list's accessible name.
 * @param props.options - The choices matching what is typed.
 * @param props.values - The values the field holds.
 * @param props.active - The option the keyboard is on.
 * @param props.boxRef - The field's box, which the list is placed under.
 * @param props.onToggle - Adds or removes a value.
 */
export function ChipsOptions(props: Readonly<ChipsOptionsProps>) {
  const { id, options, values, active, boxRef, onToggle } = props;
  const listRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const box = boxRef.current?.getBoundingClientRect();

    if (!list || !box) {
      return;
    }

    list.style.top = `${box.bottom + 4}px`;
    list.style.left = `${box.left}px`;
    list.style.width = `${box.width}px`;

    const landed = list.getBoundingClientRect();

    list.style.top = `${box.bottom + 4 - (landed.top - (box.bottom + 4))}px`;
    list.style.left = `${box.left - (landed.left - box.left)}px`;
  });

  return (
    <ul
      id={id}
      ref={listRef}
      role="listbox"
      aria-multiselectable="true"
      aria-label={props.label}
      className="
        fixed z-50 m-0 max-h-72 min-w-28 list-none overflow-y-auto rounded-sm border border-border
        bg-popover p-1 text-popover-foreground shadow-md
      "
    >
      {options.map((choice, index) => (
        <li
          key={choice.value}
          id={`${id}-${index}`}
          role="option"
          aria-selected={values.includes(choice.value)}
          className={cn(
            `
              relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2
              text-base select-none
            `,
            index === active && 'bg-hover-light',
            'hover:bg-hover-light'
          )}
          /*
            Chooses on press and keeps the input focused, so the list stays open; the keyboard
            chooses through the input, which owns focus and names the active option.
          */
          onMouseDown={(event) => {
            event.preventDefault();
            onToggle(choice.value);
          }}
        >
          <AkCheckbox
            checked={values.includes(choice.value)}
            tabIndex={-1}
            aria-hidden="true"
            className="pointer-events-none size-3.5 [&_svg]:size-3"
          />

          {choice.label}
        </li>
      ))}
    </ul>
  );
}
