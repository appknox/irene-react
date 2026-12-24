import { describe, expect, it } from 'vitest';

import { nextSort, sortRows } from './table-sort';
import type { ViewColumn } from './state';

const column = (field: string, type: string): ViewColumn => ({
  field,
  label: field,
  type,
  selected: true,
});

const COLUMNS = [
  column('app', 'string'),
  column('findings', 'integer'),
  column('severity', 'string'),
];

const ROWS = [
  { app: 'wallet', findings: 9, severity: 'Low' },
  { app: 'Bank', findings: 12, severity: 'Critical' },
  { app: 'shop', findings: 2, severity: 'Medium' },
];

describe('nextSort', () => {
  it('goes ascending, then descending, then off, and starts again on another column', () => {
    const asc = nextSort(null, 'app');
    const desc = nextSort(asc, 'app');

    expect(asc).toEqual({ field: 'app', direction: 'asc' });
    expect(desc).toEqual({ field: 'app', direction: 'desc' });
    expect(nextSort(desc, 'app')).toBeNull();
    expect(nextSort(desc, 'findings')).toEqual({ field: 'findings', direction: 'asc' });
  });
});

describe('sortRows', () => {
  it('keeps the rows as they came without a sort', () => {
    expect(sortRows(ROWS, null, COLUMNS)).toBe(ROWS);
  });

  it('sorts numbers as numbers and text without regard to case', () => {
    expect(
      sortRows(ROWS, { field: 'findings', direction: 'desc' }, COLUMNS).map((row) => row.findings)
    ).toEqual([12, 9, 2]);

    expect(
      sortRows(ROWS, { field: 'app', direction: 'asc' }, COLUMNS).map((row) => row.app)
    ).toEqual(['Bank', 'shop', 'wallet']);
  });

  it('sorts severities by how serious they are, as the design does', () => {
    expect(
      sortRows(ROWS, { field: 'severity', direction: 'asc' }, COLUMNS).map((row) => row.severity)
    ).toEqual(['Critical', 'Medium', 'Low']);
  });

  it('puts empty values last whichever way it sorts', () => {
    const rows = [{ app: null }, { app: 'b' }, { app: 'a' }];

    expect(
      sortRows(rows, { field: 'app', direction: 'desc' }, COLUMNS).map((row) => row.app)
    ).toEqual(['b', 'a', null]);
  });

  it('sorts a date column by when, not by its text', () => {
    const columns = [column('scanned', 'datetime')];

    const rows = [
      { scanned: '2026-03-01T00:00:00Z' },
      { scanned: '2025-12-31T00:00:00Z' },
      { scanned: '2026-01-15T00:00:00Z' },
    ];

    expect(
      sortRows(rows, { field: 'scanned', direction: 'asc' }, columns).map((row) => row.scanned)
    ).toEqual(['2025-12-31T00:00:00Z', '2026-01-15T00:00:00Z', '2026-03-01T00:00:00Z']);
  });

  it('sorts a column the view does not list as text', () => {
    const rows = [{ note: 'b10' }, { note: 'B2' }, { note: 'a' }];

    expect(sortRows(rows, { field: 'note', direction: 'asc' }, []).map((row) => row.note)).toEqual([
      'a',
      'B2',
      'b10',
    ]);
  });
});
