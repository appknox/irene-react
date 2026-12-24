import { formatCellValue } from '@/features/reports/utils/report-data';
import type { ApiReportRow } from '@irene/api/services/saved-report';

import type { ViewColumn } from './state';

const DATE_TYPES = new Set(['datetime', 'date']);
const NUMBER_TYPES = new Set(['integer', 'float', 'number']);

/** Severities sort by how serious they are, most serious first when ascending, as the design orders them. */
const SEVERITY_RANK: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

/** Which way a column is sorted. */
export type SortDirection = 'asc' | 'desc';

/** The column the rows are sorted by, if any. */
export interface ReportSort {
  field: string;
  direction: SortDirection;
}

/** The next sort a header click gives: ascending, then descending, then none. */
export const nextSort = (current: ReportSort | null, field: string): ReportSort | null => {
  if (current?.field !== field) {
    return { field, direction: 'asc' };
  }

  return current.direction === 'asc' ? { field, direction: 'desc' } : null;
};

/** Compares two cell values of a column by its type; empty values go last either way. */
const _compare = (a: unknown, b: unknown, type: string) => {
  if (DATE_TYPES.has(type)) {
    return new Date(String(a)).getTime() - new Date(String(b)).getTime();
  }

  if (NUMBER_TYPES.has(type) && !Number.isNaN(Number(a)) && !Number.isNaN(Number(b))) {
    return Number(a) - Number(b);
  }

  return formatCellValue(a).localeCompare(formatCellValue(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
};

const _isEmpty = (value: unknown) => value === null || value === undefined || value === '';

/** The rows in sort order, a copy; with no sort, as they came. */
export const sortRows = (rows: ApiReportRow[], sort: ReportSort | null, columns: ViewColumn[]) => {
  if (!sort) {
    return rows;
  }

  const type = columns.find((column) => column.field === sort.field)?.type ?? 'string';
  const sign = sort.direction === 'asc' ? 1 : -1;

  const isSeverity =
    rows.length > 0 && rows.every((row) => String(row[sort.field]) in SEVERITY_RANK);

  if (isSeverity) {
    const rank = (row: ApiReportRow) => SEVERITY_RANK[String(row[sort.field])] ?? 99;

    return [...rows].sort((left, right) => (rank(left) - rank(right)) * sign);
  }

  return [...rows].sort((left, right) => {
    const a = left[sort.field];
    const b = right[sort.field];

    if (_isEmpty(a) || _isEmpty(b)) {
      return Number(_isEmpty(a)) - Number(_isEmpty(b));
    }

    return _compare(a, b, type) * sign;
  });
};

/** How a column header reads its sort: to assistive tech, and as its icon. */
export const SORT_STATE = {
  asc: { ariaSort: 'ascending', icon: 'lucide:arrow-up' },
  desc: { ariaSort: 'descending', icon: 'lucide:arrow-down' },
  none: { ariaSort: 'none', icon: 'lucide:chevrons-up-down' },
} as const;
