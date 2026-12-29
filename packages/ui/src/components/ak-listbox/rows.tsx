import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';
import type { AkListboxOption } from '@irene/ui/ak-listbox';

// How long a letter stays part of the run being typed.
const TYPEAHEAD_RESET_MS = 500;

// How tall every row is drawn, which is what the rows are positioned by.
const ROW_HEIGHT = 36;

// How tall the list grows before it scrolls.
const MAX_LIST_HEIGHT = 324;

interface RowLabelProps {
  label: string;
}

/**
 * One row's name, read in full from a tooltip where the row cuts it.
 *
 * @param props.label - What the row reads.
 */
function RowLabel({ label }: Readonly<RowLabelProps>) {
  const text = useRef<HTMLSpanElement>(null);
  const [isCut, setIsCut] = useState(false);

  /*
    Measured again whenever the row changes width: a row is first drawn before
    the panel it sits in has been given one, where every name reads as cut.
  */
  useEffect(() => {
    const element = text.current;

    if (element === null) {
      return;
    }

    const measure = () => setIsCut(element.scrollWidth > element.clientWidth);

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(element);

    return () => observer.disconnect();
  }, [label]);

  return (
    <AkTooltip title={label} disabled={!isCut} side="left" arrow>
      <span ref={text} className="min-w-0 flex-1 truncate">
        {label}
      </span>
    </AkTooltip>
  );
}

interface AkListboxRowsProps {
  options: AkListboxOption[];
  chosenIndex: number;
  listId: string;
  label?: string;
  onChoose: (index: number) => void;
}

/**
 * The rows of a listbox, drawn only while the panel is open.
 *
 * The scrollable element and the virtualizer that measures it are held here
 * together, which is how `@tanstack/react-virtual` is meant to be used, and it
 * takes the focus so the keys reach it rather than the panel around it.
 *
 * @param props.options - The choices, in the order they are drawn.
 * @param props.chosenIndex - Which row is chosen, or -1 where none is.
 * @param props.listId - Names the list, which the trigger points at.
 * @param props.label - Names the list for assistive technology.
 * @param props.onChoose - Called with the index chosen.
 */
export function AkListboxRows({
  options,
  chosenIndex,
  listId,
  label,
  onChoose,
}: Readonly<AkListboxRowsProps>) {
  const listElement = useRef<HTMLDivElement>(null);
  const typedRun = useRef({ query: '', at: 0 });

  const [activeIndex, setActiveIndex] = useState(Math.max(chosenIndex, 0));

  /*
    The compiler cannot memoize a virtualizer, which hands back functions that
    read the element as it is now, so it leaves this component alone. Nothing
    memoized is given those functions, which is the case that would break.

    The rule is off rather than answered, because the library has yet to read as
    compatible: https://github.com/TanStack/virtual/issues/1119
  */
  // eslint-disable-next-line sonarjs/todo-tag
  // TODO: take the suppression below off once that issue is closed.
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: options.length,
    getScrollElement: () => listElement.current,
    estimateSize: () => ROW_HEIGHT,
  });

  const scrollToRow = rowVirtualizer.scrollToIndex;

  // The list opens on the chosen row and keeps the active one in view as it moves.
  useEffect(() => {
    scrollToRow(activeIndex, { align: 'auto' });
  }, [activeIndex, scrollToRow]);

  // The panel around this takes the focus as it opens, and hands it on to the rows.
  useEffect(() => {
    listElement.current?.focus();
  }, []);

  // Moves the active row, stopping at either end of the list.
  const moveActiveRow = (index: number) =>
    setActiveIndex(Math.min(Math.max(index, 0), options.length - 1));

  /*
    A single letter moves past the active row, so pressing it again walks
    through the options that share it. A longer run starts at the active row,
    which the earlier letters already matched. Both wrap.
  */
  const jumpToTypedLetters = (letter: string) => {
    const now = Date.now();
    const sameRun = now - typedRun.current.at <= TYPEAHEAD_RESET_MS;
    const query = ((sameRun ? typedRun.current.query : '') + letter).toLowerCase();

    typedRun.current = { query, at: now };

    const startIndex = query.length === 1 ? activeIndex + 1 : activeIndex;

    for (let step = 0; step < options.length; step += 1) {
      const index = (startIndex + step) % options.length;

      if (options[index]?.label.toLowerCase().startsWith(query)) {
        moveActiveRow(index);

        return;
      }
    }
  };

  // Moves the active row, chooses it, or jumps to the option the letters name.
  const handleListKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const actionByKey: Record<string, () => void> = {
      ArrowDown: () => moveActiveRow(activeIndex + 1),
      ArrowUp: () => moveActiveRow(activeIndex - 1),
      Home: () => moveActiveRow(0),
      End: () => moveActiveRow(options.length - 1),
      Enter: () => onChoose(activeIndex),
      ' ': () => onChoose(activeIndex),
    };

    const handler = actionByKey[event.key];

    if (handler !== undefined) {
      event.preventDefault();
      handler();

      return;
    }

    if (event.key.length === 1) {
      jumpToTypedLetters(event.key);
    }
  };

  /*
    The rows are read from the event rather than each carrying handlers of its
    own, so a list of any length costs one listener.
  */
  const getRowIndex = (target: EventTarget) => {
    const row = target instanceof HTMLElement ? target.closest<HTMLElement>('[data-index]') : null;

    return Number(row?.dataset.index ?? -1);
  };

  return (
    <div
      ref={listElement}
      id={listId}
      role="listbox"
      tabIndex={-1}
      aria-label={label}
      aria-activedescendant={`${listId}-${activeIndex}`}
      style={{ height: Math.min(options.length * ROW_HEIGHT, MAX_LIST_HEIGHT) }}
      className="w-full scroll-my-1 overflow-x-hidden overflow-y-auto outline-hidden"
      onKeyDown={handleListKeys}
      onClick={(event) => onChoose(getRowIndex(event.target))}
      onMouseMove={(event) => {
        const index = getRowIndex(event.target);

        if (index !== -1) {
          setActiveIndex(index);
        }
      }}
    >
      {/* As tall as the whole list, so the scrollbar reads its length. */}
      <div className="relative w-full" style={{ height: rowVirtualizer.getTotalSize() }}>
        {rowVirtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            id={`${listId}-${virtualItem.index}`}
            role="option"
            data-index={virtualItem.index}
            aria-selected={virtualItem.index === chosenIndex}
            aria-posinset={virtualItem.index + 1}
            aria-setsize={options.length}
            style={{ height: virtualItem.size, transform: `translateY(${virtualItem.start}px)` }}
            className={cn(
              `
                absolute top-0 left-0 flex w-full cursor-default items-center gap-2 rounded-sm
                py-1.5 pr-8 pl-2 text-base
              `,
              'outline-hidden select-none',
              "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
              "[&_svg:not([class*='text-'])]:text-muted-foreground",
              virtualItem.index === activeIndex && 'bg-accent text-accent-foreground',
              virtualItem.index === chosenIndex && 'bg-accent'
            )}
          >
            <RowLabel label={options[virtualItem.index]?.label ?? ''} />

            {virtualItem.index === chosenIndex && (
              <span
                data-slot="listbox-item-indicator"
                className="absolute right-2 flex size-3.5 items-center justify-center"
              >
                <AkIcon name="material-symbols:check" />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
