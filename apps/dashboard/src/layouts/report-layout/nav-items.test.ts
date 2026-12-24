import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildReportNavItems } from './nav-items';

describe('buildReportNavItems', () => {
  it('offers Generate Report and Saved reports', () => {
    const items = buildReportNavItems(3, true);

    expect(items.map((item) => item.to)).toEqual([
      '/dashboard/reports/generate',
      '/dashboard/reports/saved',
    ]);
  });

  it('keeps Generate Report marked while a generated report is open', () => {
    const [generate] = buildReportNavItems(0, true);

    expect(generate?.activeWhen).toEqual(['/dashboard/reports/preview/$reportId']);
  });

  it('adds the count to Saved reports once there are some', () => {
    const [, saved] = buildReportNavItems(3, true);

    expect(saved).toMatchObject({
      label: akMT('reportModule.savedReports.title'),
      to: '/dashboard/reports/saved',
      badge: '3',
    });
  });

  it('shows no count while nothing is saved', () => {
    const [, saved] = buildReportNavItems(0, true);

    expect(saved?.badge).toBeUndefined();
  });

  it('leaves Saved reports out where the mode cannot save', () => {
    const items = buildReportNavItems(3, false);

    expect(items.map((item) => item.to)).toEqual(['/dashboard/reports/generate']);
  });
});
