import { describe, expect, it } from 'vitest';

import { akMT } from '@irene/translations/intl';

import { describeChangesInWords } from './use-report-view';

describe('describeChangesInWords', () => {
  it('names every kind of change, in order', () => {
    expect(
      describeChangesInWords({
        hiddenColumns: 0,
        shownColumns: 2,
        reordered: true,
        filtersChanged: true,
        chartChanged: true,
      })
    ).toBe(
      [
        akMT('reportModule.view.columnsShown', { count: 2 }),
        akMT('reportModule.view.columnsReordered'),
        akMT('reportModule.view.filtersChanged'),
        akMT('reportModule.view.chartChanged'),
      ].join(', ')
    );
  });

  it('says nothing when nothing changed', () => {
    expect(
      describeChangesInWords({
        hiddenColumns: 0,
        shownColumns: 0,
        reordered: false,
        filtersChanged: false,
        chartChanged: false,
      })
    ).toBe('');
  });
});
