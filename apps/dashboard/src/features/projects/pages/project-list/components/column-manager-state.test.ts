import { describe, expect, it } from 'vitest';

import {
  columnsAreDefault,
  orderedColumns,
  reorderColumns,
  resetColumns,
  selectAllColumns,
  toggleColumn,
} from '@/features/projects/pages/project-list/components/column-manager-state';

import { DEFAULT_PROJECT_COLUMNS, type ProjectColumn } from '@/features/projects/utils/columns';

/**
 * Reads a position the list is known to hold.
 *
 * It throws rather than returning `undefined`, so a test that indexes past the
 * end fails where it indexes instead of further down on a missing field.
 *
 * @param list - What to read from.
 * @param index - The position to read.
 */
function entryAt<T>(list: readonly T[], index: number) {
  const item = list[index];

  if (item === undefined) {
    throw new Error(`the list holds nothing at ${index}`);
  }

  return item;
}

const columns = () => DEFAULT_PROJECT_COLUMNS.map((column) => ({ ...column }));
const fieldsOf = (list: ProjectColumn[]) => orderedColumns(list).map((column) => column.field);

const columnFor = (list: ProjectColumn[], field: string) =>
  list.find((column) => column.field === field);

describe('orderedColumns', () => {
  it('reads them in the order they are numbered, not the order they are originalOrder', () => {
    const scrambled = [...columns()].reverse();

    expect(fieldsOf(scrambled)).toEqual(fieldsOf(columns()));
  });

  it('leaves the list it is given alone', () => {
    const original = columns();
    const originalOrder = [...original];

    orderedColumns(original);

    expect(original).toEqual(originalOrder);
  });
});

describe('toggleColumn', () => {
  it('turns one column over and leaves the rest', () => {
    const before = columns();
    const field = entryAt(before, 1).field;
    const after = toggleColumn(before, field);

    expect(columnFor(after, field)?.selected).toBe(!columnFor(before, field)?.selected);

    expect(after.filter((column) => column.field !== field)).toEqual(
      before.filter((column) => column.field !== field)
    );
  });

  it('builds a new list rather than changing the draft in place', () => {
    const before = columns();

    expect(toggleColumn(before, entryAt(before, 0).field)).not.toBe(before);
    expect(entryAt(before, 0).selected).toBe(entryAt(DEFAULT_PROJECT_COLUMNS, 0).selected);
  });

  it('ignores a field no column carries', () => {
    expect(toggleColumn(columns(), 'nothing')).toEqual(columns());
  });
});

describe('selectAllColumns', () => {
  it('shows every column that may be hidden', () => {
    const after = selectAllColumns(columns(), true);

    expect(after.filter((column) => column.isHideable).every((column) => column.selected)).toBe(
      true
    );
  });

  it('hides them all again', () => {
    const after = selectAllColumns(columns(), false);

    expect(after.filter((column) => column.isHideable).some((column) => column.selected)).toBe(
      false
    );
  });

  it('leaves a column that may not be hidden showing', () => {
    const after = selectAllColumns(columns(), false);
    const fixed = after.filter((column) => !column.isHideable);

    expect(fixed.length).toBeGreaterThan(0);
    expect(fixed.every((column) => column.selected)).toBe(true);
  });
});

describe('resetColumns', () => {
  it('puts back both what is shown and where it sits', () => {
    const changed = reorderColumns(
      toggleColumn(columns(), entryAt(DEFAULT_PROJECT_COLUMNS, 2).field),
      entryAt(DEFAULT_PROJECT_COLUMNS, 3).field,
      entryAt(DEFAULT_PROJECT_COLUMNS, 1).field
    );

    const after = resetColumns(changed);

    expect(fieldsOf(after)).toEqual(fieldsOf(columns()));
    expect(columnsAreDefault(after)).toBe(true);
  });
});

describe('columnsAreDefault', () => {
  it('is true for the columns as declared', () => {
    expect(columnsAreDefault(columns())).toBe(true);
  });

  it('is false once one is hidden', () => {
    const hideableColumn = entryAt(
      columns().filter((column) => column.isHideable),
      0
    );

    expect(columnsAreDefault(toggleColumn(columns(), hideableColumn.field))).toBe(false);
  });

  it('is false once one is moved', () => {
    const moved = reorderColumns(
      columns(),
      entryAt(DEFAULT_PROJECT_COLUMNS, 3).field,
      entryAt(DEFAULT_PROJECT_COLUMNS, 1).field
    );

    expect(columnsAreDefault(moved)).toBe(false);
  });
});

describe('reorderColumns', () => {
  it('drops one column into another place and pushes the rest along', () => {
    const before = fieldsOf(columns());
    const after = fieldsOf(reorderColumns(columns(), entryAt(before, 3), entryAt(before, 1)));

    expect(after[1]).toBe(before[3]);
    expect(after[2]).toBe(before[1]);
    expect(after).toHaveLength(before.length);
  });

  it('numbers the result from the top, so the order survives being stored', () => {
    const before = fieldsOf(columns());
    const after = reorderColumns(columns(), entryAt(before, 3), entryAt(before, 1));

    expect(orderedColumns(after).map((column) => column.order)).toEqual(
      after.map((_, index) => index)
    );
  });

  it('keeps every column', () => {
    const before = fieldsOf(columns());
    const after = fieldsOf(reorderColumns(columns(), entryAt(before, 2), entryAt(before, 0)));

    expect([...after].sort((a, b) => a.localeCompare(b))).toEqual(
      [...before].sort((a, b) => a.localeCompare(b))
    );
  });

  it('changes nothing when a column is dropped on itself', () => {
    const before = columns();
    const field = entryAt(before, 2).field;

    expect(reorderColumns(before, field, field)).toBe(before);
  });

  it.each([
    ['the column moved', 'nothing', entryAt(DEFAULT_PROJECT_COLUMNS, 1).field],
    ['the column it lands on', entryAt(DEFAULT_PROJECT_COLUMNS, 1).field, 'nothing'],
  ])('changes nothing when %s is not there', (_, source, target) => {
    const before = columns();

    expect(reorderColumns(before, source, target)).toBe(before);
  });
});
