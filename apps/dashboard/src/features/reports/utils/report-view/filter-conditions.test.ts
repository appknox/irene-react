import { describe, expect, it } from 'vitest';

import type { ApiReportFilterSection } from '@irene/api/services/saved-report';

import { fromFilterSections, REPORT_FILTER_SECTION } from './filter-conditions';

describe('fromFilterSections', () => {
  it('reads a section Luna sent without details as no conditions', () => {
    const sections: ApiReportFilterSection[] = JSON.parse(
      JSON.stringify([{ id: REPORT_FILTER_SECTION, filter_details: null }])
    );

    expect(fromFilterSections(sections)).toEqual([]);
  });

  it('skips an AND, OR or NOT group that holds no conditions', () => {
    expect(
      fromFilterSections([
        {
          id: REPORT_FILTER_SECTION,
          filter_details: { app: 'wallet', OR: null, AND: ['x'], NOT: 'y' },
        },
      ])
    ).toEqual([{ field: 'app', operator: 'eq', value: 'wallet' }]);
  });
});
