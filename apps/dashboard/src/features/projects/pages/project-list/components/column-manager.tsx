import { useState, type DragEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkChip } from '@irene/ui/ak-chip';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import type { ProjectColumn } from '@/features/projects/utils/columns';

import {
  columnsAreDefault,
  orderedColumns,
  reorderColumns,
  resetColumns,
  selectAllColumns,
  toggleColumn,
} from './column-manager-state';

interface ColumnManagerProps {
  columns: ProjectColumn[];
  onApply: (columns: ProjectColumn[]) => void;
}

/**
 * Chooses which columns the table draws and the order they sit in.
 *
 * It works on a copy, so nothing reaches the table until Apply: closing the
 * panel discards whatever was changed. A pinned column can be neither hidden
 * nor moved; one that is merely not hideable can still be dragged. Apply is
 * refused with nothing selected, which would leave an empty table.
 *
 * @param props.columns - The table's columns as they stand.
 * @param props.onApply - Called with the columns to draw from now on.
 */
export function ColumnManager({ columns, onApply }: Readonly<ColumnManagerProps>) {
  const [draft, setDraft] = useState(columns);
  const [draggedField, setDraggedField] = useState<string | null>(null);
  const [dropTargetField, setDropTargetField] = useState<string | null>(null);

  const listed = orderedColumns(draft);
  const selectedCount = listed.filter((column) => column.selected).length;
  const hideable = listed.filter((column) => column.isHideable);
  const allHideableSelected = hideable.length > 0 && hideable.every((column) => column.selected);

  const handleDrop = (targetField: string) => {
    setDropTargetField(null);

    if (draggedField && draggedField !== targetField) {
      setDraft((current) => reorderColumns(current, draggedField, targetField));
    }
  };

  /*
    What one row does at each stage of a drag. The default on dragover and drop
    has to be prevented, because the browser refuses the drop otherwise.
  */
  const dragHandlers = (field: string) => ({
    onDragStart: () => setDraggedField(field),
    onDragLeave: () => setDropTargetField((current) => (current === field ? null : current)),

    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setDropTargetField(field === draggedField ? null : field);
    },

    onDrop: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      handleDrop(field);
    },

    onDragEnd: () => {
      setDraggedField(null);
      setDropTargetField(null);
    },
  });

  return (
    <div className="flex h-full w-full flex-col gap-3.5" data-test-project-column-manager>
      <div className="flex w-full items-center justify-between px-5.25 pt-3.5">
        <AkTypography variant="body1" fontWeight="medium">
          {akMT('projectList.selectColumns')}
        </AkTypography>

        <AkChip
          variant="semi-filled"
          color="success"
          size="small"
          className="h-6"
          label={`(${selectedCount}/${listed.length}) ${akMT('selected')}`}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-1.5 px-5.25">
        <AkCheckbox
          checked={allHideableSelected}
          onCheckedChange={(checked) =>
            setDraft((current) => selectAllColumns(current, checked === true))
          }
          data-test-project-column-manager-select-all
        />

        <AkTypography tag="span">{akMT('selectAll')}</AkTypography>
      </label>

      <AkDivider />

      <div
        className="flex min-w-112.5 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5"
        data-test-project-column-manager-list
      >
        {listed.map((column) => (
          <div
            key={column.field}
            draggable={!column.isFixed}
            {...dragHandlers(column.field)}
            className={cn(
              'flex w-full items-center justify-between rounded-xs transition-all duration-150',
              !column.isFixed && 'cursor-grab hover:bg-neutral-100 active:cursor-grabbing',
              draggedField === column.field && 'scale-[0.98] bg-neutral-100 opacity-50 shadow-7',
              dropTargetField === column.field && 'shadow-[inset_0_-2px_0_0_var(--color-primary)]'
            )}
            data-test-project-column-manager-item={column.field}
          >
            <label
              className={cn('flex items-center gap-1.5', column.isHideable && 'cursor-pointer')}
            >
              <AkCheckbox
                checked={column.isFixed ? true : column.selected}
                disabled={!column.isHideable}
                onCheckedChange={() => setDraft((current) => toggleColumn(current, column.field))}
                data-test-project-column-manager-checkbox={column.field}
              />

              <AkTypography tag="span">{akMT(column.name)}</AkTypography>
            </label>

            {!column.isFixed && (
              <AkIcon
                name="material-symbols:reorder"
                className="size-5.25 cursor-grab text-foreground-muted"
                data-test-project-column-manager-handle
              />
            )}
          </div>
        ))}
      </div>

      <div
        className="
          relative z-10 flex w-full items-center justify-between bg-background px-5.25 py-3.5
          shadow-4
        "
      >
        <AkButton
          variant="outlined"
          color="neutral"
          disabled={columnsAreDefault(draft)}
          onClick={() => setDraft((current) => resetColumns(current))}
          data-test-project-column-manager-reset
        >
          {akMT('resetToDefault')}
        </AkButton>

        <AkButton
          variant="filled"
          color="primary"
          disabled={selectedCount === 0}
          onClick={() => onApply(draft)}
          data-test-project-column-manager-apply
        >
          {akMT('apply')}
        </AkButton>
      </div>
    </div>
  );
}
