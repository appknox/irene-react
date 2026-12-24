import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';

import { useFittingChips } from '@/features/reports/hooks/report-view/use-fitting-chips';

import { ChipsOptions } from './chips-options';

/** One value a chips field can hold. */
export interface ChipChoice {
  value: string;
  label: string;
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

  const labelOf = (value: string) =>
    choices?.find((choice) => choice.value === value)?.label ?? value;

  const shown = useFittingChips(values.length, lineRef, measureRef);
  const folded = values.slice(shown);

  const options = (choices ?? []).filter((choice) =>
    choice.label.toLowerCase().includes(draft.trim().toLowerCase())
  );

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
          'focus-within:border-neutral-500 focus-within:shadow-21',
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
            // A button, so a keyboard can reach the tooltip that lists the values folded away.
            <AkTooltip title={folded.map(labelOf).join(', ')}>
              <AkButton
                variant="text"
                color="textPrimary"
                noPadding
                aria-label={values.map(labelOf).join(', ')}
                className="
                  h-auto cursor-default rounded-xs font-normal
                  hover:no-underline
                  focus-visible:no-underline focus-visible:ring-2 focus-visible:ring-primary
                "
                data-test-report-filter-overflow
              >
                <AkChip
                  size="small"
                  variant="filled"
                  label={`+${folded.length}`}
                  labelClassName="mx-1.5"
                  className="rounded-xs **:data-[slot=chip-delete]:mr-1"
                />
              </AkButton>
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
        <ChipsOptions
          id={listId}
          label={props.label}
          options={options}
          values={values}
          active={active}
          boxRef={boxRef}
          onToggle={toggle}
        />
      )}
    </div>
  );
}
