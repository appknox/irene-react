import { useCallback, useState } from 'react';

import { readStoredValue, writeStoredValue } from '@irene/utils/local-storage';
import { storedColumnPreferencesSchema } from '@/features/projects/schemas/column-preferences';
import { DEFAULT_PROJECT_COLUMNS, type ProjectColumn } from '@/features/projects/utils/columns';

/** Where the table's layout is kept. Namespaced, as every key this app writes is. */
const STORAGE_KEY = 'irene:project-list-columns';

/*
  The key the Ember listing wrote. It is read once, so a reader who set the
  table up there opens the same table here, and is not written back.
*/
const LEGACY_STORAGE_KEY = 'projectListColumnPreferences';

const _parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/*
  A stored blob that no longer parses is discarded rather than patched, which
  draws the default table instead of a half-built one.
*/
function readColumnPreferences(): ProjectColumn[] {
  const stored = readStoredValue(STORAGE_KEY, LEGACY_STORAGE_KEY);

  if (!stored) {
    return DEFAULT_PROJECT_COLUMNS;
  }

  const parsed = storedColumnPreferencesSchema.safeParse(_parseJson(stored));

  if (!parsed.success) {
    return DEFAULT_PROJECT_COLUMNS;
  }

  return DEFAULT_PROJECT_COLUMNS.map((column) => {
    const preference = parsed.data[column.field];

    return preference ? { ...column, ...preference } : column;
  });
}

/**
 * The project table's layout, remembered across visits.
 *
 * The stored layout is read once, when the listing first draws, so the table
 * does not rebuild itself on every render.
 *
 * @returns The columns, and a setter that also stores them.
 */
export function useColumnPreferences() {
  const [columns, setColumns] = useState<ProjectColumn[]>(readColumnPreferences);

  const applyColumns = useCallback((next: ProjectColumn[]) => {
    setColumns(next);

    const preferences = Object.fromEntries(
      next.map((column) => [
        column.field,
        {
          selected: column.selected,
          order: column.order,
          width: column.width,
          minWidth: column.minWidth,
        },
      ])
    );

    writeStoredValue(STORAGE_KEY, JSON.stringify(preferences));
  }, []);

  return { columns, applyColumns };
}
