import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useColumnPreferences } from '@/features/projects/hooks/use-column-preferences';
import { DEFAULT_PROJECT_COLUMNS } from '@/features/projects/utils/columns';

const STORAGE_KEY = 'irene:project-list-columns';
const LEGACY_STORAGE_KEY = 'projectListColumnPreferences';

/**
 * The first column the reader may hide.
 *
 * It throws when the declaration carries none, so a test that depends on one
 * fails here rather than on a missing field further down.
 */
function firstHideableColumn() {
  const column = DEFAULT_PROJECT_COLUMNS.find((entry) => entry.isHideable);

  if (column === undefined) {
    throw new Error('no column may be hidden');
  }

  return column;
}

const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

describe('useColumnPreferences', () => {
  it('opens on the columns as they are declared', () => {
    const { result } = renderHook(() => useColumnPreferences());

    expect(result.current.columns).toEqual(DEFAULT_PROJECT_COLUMNS);
  });

  it('stores what is applied, keyed by column', () => {
    const { result } = renderHook(() => useColumnPreferences());
    const field = firstHideableColumn().field;

    act(() =>
      result.current.applyColumns(
        DEFAULT_PROJECT_COLUMNS.map((column) =>
          column.field === field ? { ...column, selected: false } : column
        )
      )
    );

    expect(stored()[field]).toMatchObject({ selected: false });
  });

  it('opens on the stored layout next time', () => {
    const field = firstHideableColumn().field;

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ [field]: { selected: false } }));

    const { result } = renderHook(() => useColumnPreferences());

    expect(result.current.columns.find((column) => column.field === field)?.selected).toBe(false);
  });

  it('carries over the layout the Ember listing stored', () => {
    const field = firstHideableColumn().field;

    window.localStorage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({ [field]: { selected: false } })
    );

    const { result } = renderHook(() => useColumnPreferences());

    expect(result.current.columns.find((column) => column.field === field)?.selected).toBe(false);
  });

  it('takes the header and the kind from the code, not from what was stored', () => {
    const column = firstHideableColumn();

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ [column.field]: { selected: true, name: 'a stale header' } })
    );

    const { result } = renderHook(() => useColumnPreferences());
    const read = result.current.columns.find((entry) => entry.field === column.field);

    expect(read?.name).toBe(column.name);
  });

  it('draws the declared table when the stored layout no longer parses', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');

    expect(renderHook(() => useColumnPreferences()).result.current.columns).toEqual(
      DEFAULT_PROJECT_COLUMNS
    );
  });

  it('draws the declared table when the stored layout is the wrong shape', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ fileID: { selected: 'yes' } }));

    expect(renderHook(() => useColumnPreferences()).result.current.columns).toEqual(
      DEFAULT_PROJECT_COLUMNS
    );
  });

  it('keeps a column the stored layout says nothing about', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ nothing: { selected: false } }));

    expect(renderHook(() => useColumnPreferences()).result.current.columns).toEqual(
      DEFAULT_PROJECT_COLUMNS
    );
  });
});
