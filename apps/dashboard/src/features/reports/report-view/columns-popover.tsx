import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { cn } from '@irene/ui/cn';

import { ToolbarChip } from './body-toolbar';
import { PopoverHeader, PopoverLinkButton } from './popover-parts';
import { POPOVER_CLASS } from './popover-styles';
import type { ViewColumn } from './state';

/** Past this many columns the list gets a search, a count in its title and Show all. */
const MANY_COLUMNS = 8;

interface ColumnsPopoverProps {
  columns: ViewColumn[];
  /** Whether the columns differ from the report's own, which enables Reset. */
  isChanged: boolean;
  onChange: (columns: ViewColumn[]) => void;
  onReset: () => void;
}

/** Moves the column at from to to, keeping every other column in its order. */
const _move = (columns: ViewColumn[], from: number, to: number) => {
  if (from === to || to < 0 || to >= columns.length) {
    return columns;
  }

  const next = [...columns];
  const [moved] = next.splice(from, 1);

  if (moved) {
    next.splice(to, 0, moved);
  }

  return next;
};

/** A tick box as the design draws it: green when on, grey and locked for the last column shown. */
function ColumnCheckbox({
  label,
  checked,
  locked,
  onChange,
}: Readonly<{
  label: string;
  checked: boolean;
  locked: boolean;
  onChange: (checked: boolean) => void;
}>) {
  return (
    <label
      className={cn(
        'flex min-w-0 flex-1 items-start gap-3 py-1.75',
        locked ? 'cursor-not-allowed' : 'cursor-pointer'
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={locked}
        onChange={(event) => onChange(event.target.checked)}
      />

      <span
        aria-hidden="true"
        className={cn(
          `
            mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-xs border-2
            transition-colors
            peer-focus-visible:ring-2 peer-focus-visible:ring-primary
          `,
          !checked && 'border-border-strong bg-background',
          checked && (locked ? 'border-neutral-300 bg-neutral-300' : 'border-success bg-success')
        )}
      >
        {checked && <AkIcon name="material-symbols:check" className="size-3 text-white" />}
      </span>

      <span className="truncate text-base text-foreground">{label}</span>
    </label>
  );
}

/**
 * The columns the table and downloads show: tick to show or hide, drag by the
 * grip (or Up and Down on it) to reorder. Changes apply at once, and at least
 * one column always stays on. With many columns it adds a search, which turns
 * reordering off while it is in use.
 *
 * @param props.columns - The view's columns, in order.
 * @param props.isChanged - Whether the columns differ from the report's own.
 * @param props.onChange - Receives the new columns.
 * @param props.onReset - Goes back to the report's own columns.
 */
export function ColumnsPopover({
  columns,
  isChanged,
  onChange,
  onReset,
}: Readonly<ColumnsPopoverProps>) {
  const [search, setSearch] = useState('');
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const keyboardMoved = useRef<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedCount = columns.filter((column) => column.selected).length;
  const isMany = columns.length > MANY_COLUMNS;
  const query = search.trim().toLowerCase();

  const shown = query
    ? columns.filter((column) => column.label.toLowerCase().includes(query))
    : columns;

  const canReorder = !query;

  /* After a move with the keyboard, focus follows the column to its new place. */
  useEffect(() => {
    if (keyboardMoved.current) {
      listRef.current
        ?.querySelector<HTMLElement>(`[data-grip="${CSS.escape(keyboardMoved.current)}"]`)
        ?.focus();

      keyboardMoved.current = null;
    }
  });

  const toggle = (field: string, selected: boolean) =>
    onChange(columns.map((column) => (column.field === field ? { ...column, selected } : column)));

  const onGripKey = (event: KeyboardEvent, field: string, index: number) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      keyboardMoved.current = field;
      onChange(_move(columns, index, index + (event.key === 'ArrowUp' ? -1 : 1)));
    }
  };

  const endDrag = () => {
    setDragged(null);
    setOver(null);
  };

  return (
    <AkPopover onOpenChange={() => setSearch('')}>
      <AkPopoverTrigger asChild>
        <ToolbarChip
          icon="lucide:menu"
          label={akMT('reportModule.selectedColumns')}
          count={selectedCount}
          data-test-report-columns-trigger
        />
      </AkPopoverTrigger>

      <AkPopoverContent
        align="start"
        sideOffset={6}
        aria-label={akMT('reportModule.view.selectedColumnsTitle')}
        className={cn(POPOVER_CLASS, isMany ? 'w-85' : 'w-75')}
        data-test-report-columns
      >
        <PopoverHeader
          title={
            isMany
              ? akMT('reportModule.view.columnsCount', {
                  shown: selectedCount,
                  total: columns.length,
                })
              : akMT('reportModule.view.selectedColumnsTitle')
          }
        >
          {isMany && (
            <PopoverLinkButton
              disabled={selectedCount === columns.length}
              onClick={() => onChange(columns.map((column) => ({ ...column, selected: true })))}
            >
              {akMT('reportModule.view.showAll')}
            </PopoverLinkButton>
          )}

          <PopoverLinkButton disabled={!isChanged} onClick={onReset} data-test-report-columns-reset>
            <AkIcon name="lucide:rotate-ccw" className="size-3.25" />
            {akMT('reportModule.view.reset')}
          </PopoverLinkButton>
        </PopoverHeader>

        {isMany && (
          <div className="border-b border-divider-strong px-3 py-2">
            <label className="relative block">
              <span className="sr-only">{akMT('reportModule.view.searchColumns')}</span>

              <AkIcon
                name="material-symbols:search"
                className="
                  pointer-events-none absolute top-1/2 left-2.25 size-3.75 -translate-y-1/2
                  text-foreground-muted
                "
              />

              <input
                type="search"
                autoFocus
                value={search}
                placeholder={akMT('reportModule.view.searchColumns')}
                className="
                  h-8.5 w-full rounded-sm border border-border bg-background pr-2 pl-7.5 text-base
                  text-foreground outline-none
                  placeholder:text-foreground-muted
                  focus:border-primary focus:ring-2 focus:ring-primary/30
                "
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
        )}

        <ul
          ref={listRef}
          className="m-0 max-h-[min(52vh,420px)] min-h-0 flex-1 list-none overflow-y-auto p-1.5"
        >
          {shown.length === 0 && (
            <li className="px-2.5 py-3.5 text-base text-foreground-muted">
              {akMT('reportModule.view.noColumnMatches', { search: search.trim() })}
            </li>
          )}

          {shown.map((column) => {
            const index = columns.indexOf(column);
            const isLastShown = column.selected && selectedCount === 1;

            return (
              <li
                key={column.field}
                draggable={canReorder}
                onDragStart={(event) => {
                  setDragged(index);
                  event.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(event) => {
                  if (dragged !== null) {
                    event.preventDefault();
                    setOver(index);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();

                  if (dragged !== null) {
                    /* The line is drawn above the target, so the column lands just before it. */
                    onChange(_move(columns, dragged, dragged < index ? index - 1 : index));
                  }

                  endDrag();
                }}
                onDragEnd={endDrag}
                className={cn(
                  'group flex items-center gap-0.5 rounded-sm pr-0.5 hover:bg-neutral-100',
                  dragged === index && 'opacity-40',
                  over === index &&
                    dragged !== null &&
                    dragged !== index &&
                    'shadow-[0_-2px_0_var(--color-primary)]'
                )}
                data-test-report-column={column.field}
              >
                {canReorder ? (
                  <button
                    type="button"
                    data-grip={column.field}
                    title={akMT('reportModule.view.dragToReorder')}
                    aria-label={akMT('reportModule.view.reorderColumn', { column: column.label })}
                    className="
                      flex h-7.5 w-5.5 shrink-0 cursor-grab items-center justify-center rounded-xs
                      text-neutral-500
                      hover:text-neutral-700
                      focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none
                      active:cursor-grabbing
                    "
                    onKeyDown={(event) => onGripKey(event, column.field, index)}
                  >
                    <AkIcon name="lucide:grip-vertical" className="size-3.75" />
                  </button>
                ) : (
                  <span className="w-2" />
                )}

                <ColumnCheckbox
                  label={column.label}
                  checked={column.selected}
                  locked={isLastShown}
                  onChange={(checked) => toggle(column.field, checked)}
                />
              </li>
            );
          })}
        </ul>

        <p
          className="
            m-0 border-t border-divider-strong px-3.5 py-2.25 text-md leading-4.5
            text-foreground-muted
          "
        >
          {akMT('reportModule.view.columnsHelp')}
        </p>
      </AkPopoverContent>
    </AkPopover>
  );
}
