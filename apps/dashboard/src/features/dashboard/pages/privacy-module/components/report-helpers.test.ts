import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';

import { buildPrivacyReport } from '@tests/factories';

import { isReportBuilding, isReportBuilt, PII_HOLDS_REPORT } from './report-helpers';

describe('isReportBuilding', () => {
  it.each([ENUMS.PM_REPORT_STATUS.STARTED, ENUMS.PM_REPORT_STATUS.IN_PROGRESS])(
    'reads status %i as still being put together',
    (pdf_status) => {
      expect(isReportBuilding(buildPrivacyReport({ pdf_status }))).toBe(true);
    }
  );

  it('reads a finished report as done', () => {
    expect(
      isReportBuilding(buildPrivacyReport({ pdf_status: ENUMS.PM_REPORT_STATUS.COMPLETED }))
    ).toBe(false);
  });

  it('reads no report at all as nothing being built', () => {
    expect(isReportBuilding()).toBe(false);
  });
});

describe('isReportBuilt', () => {
  it('reads a finished report as ready to download', () => {
    expect(
      isReportBuilt(buildPrivacyReport({ pdf_status: ENUMS.PM_REPORT_STATUS.COMPLETED }))
    ).toBe(true);
  });

  it('reads a failed report as not ready', () => {
    expect(isReportBuilt(buildPrivacyReport({ pdf_status: ENUMS.PM_REPORT_STATUS.FAILED }))).toBe(
      false
    );
  });

  it('reads no report at all as not ready', () => {
    expect(isReportBuilt()).toBe(false);
  });
});

describe('PII_HOLDS_REPORT', () => {
  it('covers the scans that have not reached a verdict', () => {
    expect(PII_HOLDS_REPORT).toEqual([
      ENUMS.PM_PII_STATUS.STARTED,
      ENUMS.PM_PII_STATUS.PENDING,
    ]);
  });
});
