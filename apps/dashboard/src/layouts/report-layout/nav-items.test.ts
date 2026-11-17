import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildReportNavItems } from './nav-items';

describe('buildReportNavItems', () => {
  it('offers only Generate Report while saved reports are off', () => {
    const items = buildReportNavItems({ hasSavedReports: false, savedReportsCount: 3 });

    expect(items.map((item) => item.to)).toEqual(['/dashboard/reports/generate']);
  });

  it('keeps Generate Report marked while a generated report is open', () => {
    const [generate] = buildReportNavItems({ hasSavedReports: false, savedReportsCount: 0 });

    expect(generate?.activeWhen).toEqual(['/dashboard/reports/preview/$reportRequestId']);
  });

  it('adds Saved reports with its count once there are some', () => {
    const [, saved] = buildReportNavItems({ hasSavedReports: true, savedReportsCount: 3 });

    expect(saved).toMatchObject({
      label: akMT('reportModule.savedReports.title'),
      to: '/dashboard/reports/saved',
      badge: '3',
    });
  });

  it('shows no count while nothing is saved', () => {
    const [, saved] = buildReportNavItems({ hasSavedReports: true, savedReportsCount: 0 });

    expect(saved?.badge).toBeUndefined();
  });
});
