import type { ProjectColumn } from '@/features/projects/utils/columns';

/*
  How the column manager changes its draft. Each returns a new list rather than
  changing the one it is given, so the draft can be thrown away on cancel and
  the table keeps drawing what it was.
*/

/** Every column in the order the reader put them, which the manager lists. */
export const orderedColumns = (columns: ProjectColumn[]) =>
  [...columns].sort((a, b) => a.order - b.order);

/**
 * Shows or hides one column.
 *
 * @param columns - The columns as they stand.
 * @param field - Which column to turn over.
 * @returns A new list.
 */
export const toggleColumn = (columns: ProjectColumn[], field: string) =>
  columns.map((column) =>
    column.field === field ? { ...column, selected: !column.selected } : column
  );

/**
 * Shows or hides every column that may be hidden, leaving the rest as they are.
 *
 * @param columns - The columns as they stand.
 * @param selected - Whether they are to be shown.
 * @returns A new list.
 */
export const selectAllColumns = (columns: ProjectColumn[], selected: boolean) =>
  columns.map((column) => (column.isHideable ? { ...column, selected } : column));

/** The columns back as they were declared, both what is shown and where it sits. */
export const resetColumns = (columns: ProjectColumn[]) =>
  columns.map((column) => ({
    ...column,
    selected: Boolean(column.default),
    order: column.defaultOrder,
  }));

/**
 * Moves one column to where another sits, pushing the rest along.
 *
 * @param columns - The columns as they stand.
 * @param sourceField - The column being moved.
 * @param targetField - The column it is dropped on, whose place it takes.
 * @returns A new list, renumbered from the top.
 */
export function reorderColumns(
  columns: ProjectColumn[],
  sourceField: string,
  targetField: string
): ProjectColumn[] {
  const ordered = orderedColumns(columns);
  const sourceIndex = ordered.findIndex((column) => column.field === sourceField);
  const targetIndex = ordered.findIndex((column) => column.field === targetField);

  if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
    return columns;
  }

  const moved = ordered.splice(sourceIndex, 1)[0];

  if (!moved) {
    return columns;
  }

  ordered.splice(targetIndex, 0, moved);

  return ordered.map((column, index) => ({ ...column, order: index }));
}

/** Whether the columns sit exactly as they were declared, which is when reset has nothing to do. */
export const columnsAreDefault = (columns: ProjectColumn[]) =>
  columns.every(
    (column) => column.selected === Boolean(column.default) && column.order === column.defaultOrder
  );
