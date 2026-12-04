import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';

import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import { countFittingChips } from './chips-layout';

/** One value a chips field can hold. */
export interface ChipChoice {
  value: string;
  label: string;
}

/**
 * Tells how many chips fit on the field's line, again whenever the values or
 * the width change. The chips are measured in a copy that is never seen.
 */
function useFittingChips(
  valueCount: number,
  lineRef: RefObject<HTMLDivElement | null>,
  measureRef: RefObject<HTMLDivElement | null>
) {
  const [fitting, setFitting] = useState(valueCount);

  useLayoutEffect(() => {
    const line = lineRef.current;
    const measure = measureRef.current;

    if (!line || !measure) {
      return;
    }

    const update = () => {
      /* The last child is a sample "+N" chip; the ones before it are the values' chips. */
      const widths = [...measure.children].map((chip) => (chip as HTMLElement).offsetWidth);
      const overflowWidth = widths.pop() ?? 0;

      setFitting(countFittingChips(widths, line.clientWidth, overflowWidth));
    };

    update();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(update);

    observer.observe(line);

    return () => observer.disconnect();
  }, [valueCount, lineRef, measureRef]);

  return Math.min(fitting, valueCount);
}

interface ChipsFieldProps {
  /** The values held, shown as chips inside the box. */
  values: string[];
  /** The fixed values to pick from; without it, any text typed is added with Enter. */
  choices: ChipChoice[] | null;
  label: string;
  placeholder: string;
  error?: boolean;
  onChange: (values: string[]) => void;
}

/**
 * A multi-value field that is always one line tall: the chosen values are
 * chips inside the box, as many as fit, and the rest fold into a "+N" chip
 * whose tooltip lists every value. With choices, the list under it shows every
 * value with a checkbox, toggled with a click or the arrow keys and Enter or
 * Space; without, Enter adds what was typed. Backspace on an empty input
 * removes the last chip, and each chip has its own remove button.
 *
 * @param props.values - The values held.
 * @param props.choices - What can be picked, or null for free text.
 * @param props.label - The input's accessible name.
 * @param props.placeholder - Shown while nothing is typed and nothing held.
 * @param props.error - Marks the box as invalid.
 * @param props.onChange - Receives the new list of values.
 */
export function ChipsField(props: Readonly<ChipsFieldProps>) {
  const { values, choices, onChange } = props;
  const listId = useId();
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const labelOf = (value: string) =>
    choices?.find((choice) => choice.value === value)?.label ?? value;

  const shown = useFittingChips(values.length, lineRef, measureRef);
  const folded = values.slice(shown);

  const options = (choices ?? []).filter((choice) =>
    choice.label.toLowerCase().includes(draft.trim().toLowerCase())
  );

  /*
    The list is fixed to the box's lower edge, so a scrolling panel around the
    field does not clip it. A panel that is itself transformed becomes the
    reference for fixed positions, so where the list lands is measured and the
    difference taken out.
  */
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

  /* Escape closes the list and nothing around it, so it listens before the panel's own handler. */
  useEffect(() => {
    if (!open || !choices) {
      return;
    }

    const closeList = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };

    window.addEventListener('keydown', closeList, true);

    return () => window.removeEventListener('keydown', closeList, true);
  }, [open, choices]);

  const toggle = (value: string) => {
    onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  };

  const addTyped = () => {
    const trimmed = draft.trim();

    if (trimmed !== '' && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }

    setDraft('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const picked = open ? options[active] : undefined;

    if (event.key === 'Enter') {
      event.preventDefault();

      if (!choices) {
        addTyped();
      } else if (picked) {
        toggle(picked.value);
      }
    } else if (event.key === ' ' && choices && draft === '' && picked) {
      event.preventDefault();
      toggle(picked.value);
    } else if (event.key === 'Backspace' && draft === '' && values.length > 0) {
      onChange(values.slice(0, -1));
    } else if (choices && event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((at) => Math.min(at + 1, Math.max(options.length - 1, 0)));
    } else if (choices && event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((at) => Math.max(at - 1, 0));
    }
  };

  const chip = (value: string) => (
    <AkChip
      key={value}
      size="small"
      variant="filled"
      label={labelOf(value)}
      deleteLabel={akMT('reportModule.view.removeListValue', { value: labelOf(value) })}
      onDelete={() => onChange(values.filter((item) => item !== value))}
      labelClassName="mr-1 ml-1.5"
      className="rounded-xs **:data-[slot=chip-delete]:mr-1"
      data-test-report-filter-chip
    />
  );

  return (
    <div className="relative min-w-0" data-test-report-filter-list>
      <div
        ref={boxRef}
        className={cn(
          'relative flex h-8.5 w-full min-w-0 items-center rounded-sm border bg-background',
          'pr-7 pl-2 text-base leading-4.25 text-foreground',
          'focus-within:border-neutral-500 focus-within:shadow-[0_0_0_3px_rgba(0,0,0,0.05)]',
          props.error ? 'border-danger' : 'border-border-strong'
        )}
      >
        {/* The same chips, unseen, so their widths can be read. */}
        <div
          ref={measureRef}
          aria-hidden="true"
          className="
            pointer-events-none invisible absolute top-0 -left-[9999px] flex gap-1 whitespace-nowrap
          "
        >
          {values.map((value) => (
            <AkChip
              key={value}
              size="small"
              variant="filled"
              label={labelOf(value)}
              onDelete={() => undefined}
              labelClassName="mr-1 ml-1.5"
              className="rounded-xs **:data-[slot=chip-delete]:mr-1"
              tabIndex={-1}
            />
          ))}

          {/* A sample of the "+N" chip, for its width. */}
          <AkChip
            size="small"
            variant="filled"
            label={`+${values.length}`}
            labelClassName="mx-1.5"
            className="rounded-xs **:data-[slot=chip-delete]:mr-1"
          />
        </div>

        <div ref={lineRef} className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
          {values.slice(0, shown).map(chip)}

          {folded.length > 0 && (
            <AkTooltip title={folded.map(labelOf).join(', ')}>
              <span
                tabIndex={0}
                role="note"
                aria-label={values.map(labelOf).join(', ')}
                className="shrink-0 rounded-xs focus-visible:ring-2 focus-visible:ring-primary"
                data-test-report-filter-overflow
              >
                <AkChip
                  size="small"
                  variant="filled"
                  label={`+${folded.length}`}
                  labelClassName="mx-1.5"
                  className="rounded-xs **:data-[slot=chip-delete]:mr-1"
                />
              </span>
            </AkTooltip>
          )}

          <input
            role={choices ? 'combobox' : undefined}
            aria-label={props.label}
            aria-invalid={props.error === true}
            aria-expanded={choices ? open : undefined}
            aria-controls={choices ? listId : undefined}
            aria-autocomplete={choices ? 'list' : undefined}
            aria-activedescendant={
              choices && open && options[active] ? `${listId}-${active}` : undefined
            }
            value={draft}
            placeholder={values.length === 0 ? props.placeholder : undefined}
            className="
              h-6 min-w-[2ch] flex-1 basis-0 border-0 bg-transparent px-0.5 text-base outline-none
              placeholder:text-foreground-disabled
            "
            onChange={(event) => {
              setDraft(event.target.value);
              setActive(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
            data-test-report-filter-value
          />
        </div>

        {choices && (
          <AkIcon
            name="material-symbols:arrow-drop-down"
            className="
              pointer-events-none absolute top-1/2 right-1 size-6 -translate-y-1/2 text-foreground
            "
          />
        )}
      </div>

      {choices && open && options.length > 0 && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          aria-multiselectable="true"
          aria-label={props.label}
          className="
            fixed z-50 m-0 max-h-72 min-w-28 list-none overflow-y-auto rounded-sm border
            border-border bg-popover text-popover-foreground p-1 shadow-md
          "
        >
          {options.map((choice, index) => (
            <li
              key={choice.value}
              id={`${listId}-${index}`}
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
              /* Keeps the input focused, so the list does not close before the click lands. */
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => toggle(choice.value)}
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
      )}
    </div>
  );
}
