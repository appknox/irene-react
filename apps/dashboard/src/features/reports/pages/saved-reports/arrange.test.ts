import { describe, expect, it } from 'vitest';

import { buildSavedReportSummary } from '@tests/factories';

import { arrangeSavedReports } from './arrange';

const REPORTS = [
  buildSavedReportSummary({
    name: 'Report 10',
    query: 'Scans per month',
    created_on: '2026-11-01T00:00:00Z',
    updated_on: '2026-11-20T00:00:00Z',
  }),
  buildSavedReportSummary({
    name: 'apps per platform',
    query: 'How many apps per platform',
    created_on: '2026-11-03T00:00:00Z',
    updated_on: '2026-11-10T00:00:00Z',
  }),
  buildSavedReportSummary({
    name: 'Report 2',
    query: 'Open critical findings',
    created_on: '2026-11-02T00:00:00Z',
    updated_on: '2026-11-15T00:00:00Z',
  }),
];

const names = (reports: Array<{ name: string }>) => reports.map((report) => report.name);

describe('arrangeSavedReports', () => {
  it('orders by last change, by creation, or by name as a person reads it', () => {
    expect(names(arrangeSavedReports(REPORTS, '', 'updated'))).toEqual([
      'Report 10',
      'Report 2',
      'apps per platform',
    ]);

    expect(names(arrangeSavedReports(REPORTS, '', 'created'))).toEqual([
      'apps per platform',
      'Report 2',
      'Report 10',
    ]);

    expect(names(arrangeSavedReports(REPORTS, '', 'name'))).toEqual([
      'apps per platform',
      'Report 2',
      'Report 10',
    ]);
  });

  it('keeps pinned reports on top in every order', () => {
    const reports = REPORTS.map((report) => ({
      ...report,
      pinned: report.name === 'apps per platform',
    }));

    expect(names(arrangeSavedReports(reports, '', 'updated'))[0]).toBe('apps per platform');
    expect(names(arrangeSavedReports(reports, '', 'created'))[0]).toBe('apps per platform');
  });

  it('finds the search in the name or the question, ignoring case and outer spaces', () => {
    expect(names(arrangeSavedReports(REPORTS, '  REPORT ', 'name'))).toEqual([
      'Report 2',
      'Report 10',
    ]);

    expect(names(arrangeSavedReports(REPORTS, 'critical', 'name'))).toEqual(['Report 2']);
    expect(arrangeSavedReports(REPORTS, 'nothing like this', 'name')).toEqual([]);
  });

  it('leaves the list it was given as it was', () => {
    const before = names(REPORTS);

    arrangeSavedReports(REPORTS, '', 'name');

    expect(names(REPORTS)).toEqual(before);
  });
});
