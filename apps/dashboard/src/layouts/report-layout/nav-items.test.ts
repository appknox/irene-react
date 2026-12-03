import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { buildReportNavItems } from './nav-items';

describe('buildReportNavItems', () => {
  it('offers Generate Report and Saved reports', () => {
    const items = buildReportNavItems(3);

    expect(items.map((item) => item.to)).toEqual(['/dashboard/reports/generate', '/dashboard/reports/saved']);
  });

  it('keeps Generate Report marked while a conversation or a generated report is open', () => {
    const [generate] = buildReportNavItems(0);

    expect(generate?.activeWhen).toEqual([
      '/dashboard/reports/chat/$conversationId',
      '/dashboard/reports/preview/$reportId',
    ]);
  });

  it('adds the count to Saved reports once there are some', () => {
    const [, saved] = buildReportNavItems(3);

    expect(saved).toMatchObject({
      label: akMT('reportModule.savedReports.title'),
      to: '/dashboard/reports/saved',
      badge: '3',
    });
  });

  it('shows no count while nothing is saved', () => {
    const [, saved] = buildReportNavItems(0);

    expect(saved?.badge).toBeUndefined();
  });
});
