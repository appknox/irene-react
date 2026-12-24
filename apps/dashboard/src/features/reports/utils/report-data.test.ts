import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  formatCellValue,
  getLunaErrorMessage,
  getVisibleColumns,
} from '@/features/reports/utils/report-data';

import { akMT } from '@irene/translations/intl';
import type { ApiSavedReportColumn } from '@irene/api/services/saved-report';

const COLUMNS: ApiSavedReportColumn[] = [
  { field: 'month', label: 'Month', type: 'string', is_default: true },
  { field: 'platform', label: 'Platform', type: 'string', is_default: true },
  { field: 'uploads', label: 'Uploads', type: 'integer', is_default: true },
  { field: 'id', label: 'ID', type: 'integer', is_default: false },
];

/** A failed request carrying this body, as axios rejects. */
const refusal = (data: unknown) =>
  new AxiosError('refused', '400', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('getVisibleColumns', () => {
  it('shows the report’s defaults when the view names no columns', () => {
    expect(getVisibleColumns(COLUMNS, {}).map((c) => c.field)).toEqual([
      'month',
      'platform',
      'uploads',
    ]);
  });

  it('shows every column when none is a default', () => {
    const columns = COLUMNS.map((column) => ({ ...column, is_default: false }));

    expect(getVisibleColumns(columns, { columns: null })).toEqual(columns);
  });

  it('follows the view’s order and skips names the report no longer has', () => {
    expect(
      getVisibleColumns(COLUMNS, { columns: ['uploads', 'gone', 'id'] }).map((c) => c.field)
    ).toEqual(['uploads', 'id']);
  });
});

describe('formatCellValue', () => {
  it('writes missing values as blank and lists as text', () => {
    expect(formatCellValue(null)).toBe('');
    expect(formatCellValue(undefined)).toBe('');
    expect(formatCellValue(['M1', 'M2'])).toBe('M1, M2');
    expect(formatCellValue(0)).toBe('0');
  });
});

describe('getLunaErrorMessage', () => {
  it('uses Luna’s own message', () => {
    expect(getLunaErrorMessage(refusal({ error: true, message: 'Give the report a name.' }))).toBe(
      'Give the report a name.'
    );
  });

  it('falls back to the generic message', () => {
    expect(getLunaErrorMessage(refusal({}))).toBe(akMT('somethingWentWrong'));
    expect(getLunaErrorMessage(new Error('offline'))).toBe(akMT('somethingWentWrong'));
  });
});
