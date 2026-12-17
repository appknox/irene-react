import { faker } from '@faker-js/faker';
import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';

import {
  formatScanDate,
  scanPlatformIcon,
  scanStatusMeta,
  summaryLoading,
  summaryProgressSegments,
  summaryRowLoading,
  verdictMeta,
} from '@/features/store-release-readiness/utils/scan';

import { ASSESSMENT_STATUS_DISPLAY } from '@/features/store-release-readiness/utils/assessment';

const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;
const VERDICT = ENUMS.STORE_RELEASE_VERDICT;

/** The parts of a segment a test reads, without the colour classes. */
const shapeOf = (segments: ReturnType<typeof summaryProgressSegments>) =>
  segments.map(({ key, count, share, striped }) => ({ key, count, share, striped }));

describe('summaryProgressSegments', () => {
  it('fills the bar with untested when a settled scan has no checks', () => {
    expect(
      shapeOf(summaryProgressSegments({ failed: 0, passed: 0, untested: 0, isLoading: false }))
    ).toEqual([{ key: 'untested', count: undefined, share: 100, striped: undefined }]);
  });

  it('splits a settled scan by its counts and leaves out the empty ones', () => {
    const failed = faker.number.int({ min: 1, max: 20 });
    const untested = faker.number.int({ min: 1, max: 20 });

    expect(
      shapeOf(summaryProgressSegments({ failed, passed: 0, untested, isLoading: false }))
    ).toEqual([
      { key: 'failed', count: failed, share: undefined, striped: undefined },
      { key: 'untested', count: untested, share: undefined, striped: undefined },
    ]);
  });

  it('stripes the whole bar while a scan has nothing settled', () => {
    const untested = faker.number.int({ min: 1, max: 20 });

    expect(
      shapeOf(summaryProgressSegments({ failed: 0, passed: 0, untested, isLoading: true }))
    ).toEqual([{ key: 'loading', count: undefined, share: 100, striped: true }]);
  });

  it('draws what has settled beside a striped half while a scan is running', () => {
    const failed = faker.number.int({ min: 1, max: 20 });
    const passed = faker.number.int({ min: 1, max: 20 });
    const untested = faker.number.int({ min: 1, max: 20 });

    expect(shapeOf(summaryProgressSegments({ failed, passed, untested, isLoading: true }))).toEqual(
      [
        { key: 'failed', count: failed, share: undefined, striped: undefined },
        { key: 'passed', count: passed, share: undefined, striped: undefined },
        { key: 'loading', count: undefined, share: 50, striped: true },
      ]
    );
  });

  it('colours every segment', () => {
    const segments = summaryProgressSegments({
      failed: 1,
      passed: 1,
      untested: 1,
      isLoading: false,
    });

    expect(segments.map((segment) => segment.className)).toEqual([
      ASSESSMENT_STATUS_DISPLAY.failed.dot,
      ASSESSMENT_STATUS_DISPLAY.passed.dot,
      ASSESSMENT_STATUS_DISPLAY.untested.dot,
    ]);
  });
});

describe('scanStatusMeta', () => {
  it('marks an in-progress scan done on a card and waiting in a summary', () => {
    expect(scanStatusMeta(STATUS.IN_PROGRESS, 'card')).toMatchObject({
      labelKey: 'inProgress',
      icon: 'material-symbols:check-circle',
      colour: 'text-success',
    });

    expect(scanStatusMeta(STATUS.IN_PROGRESS, 'summary')).toMatchObject({
      labelKey: 'inProgress',
      icon: 'material-symbols:hourglass-top',
      colour: 'text-info',
    });
  });

  it.each([
    [STATUS.FAILED, 'failed', 'material-symbols:cancel', 'text-danger'],
    [STATUS.COMPLETED, 'completed', 'material-symbols:check-circle', 'text-success'],
    [
      STATUS.PARTIAL,
      'storeReleaseReadiness.partialStatus',
      'material-symbols:hourglass-top',
      'text-warning',
    ],
    [
      STATUS.NOT_STARTED,
      'notStarted',
      'material-symbols:do-not-disturb-on',
      'text-foreground-muted',
    ],
  ] as const)('reads status %s the same in both places', (status, labelKey, icon, colour) => {
    expect(scanStatusMeta(status, 'card')).toEqual({ labelKey, icon, colour });
    expect(scanStatusMeta(status, 'summary')).toEqual({ labelKey, icon, colour });
  });
});

describe('verdictMeta', () => {
  it.each([
    [
      VERDICT.HIGH_REJECTION_RISK,
      'bg-crimson-50 text-red-800',
      'text-danger',
      'storeReleaseReadiness.rejectionRiskChipHigh',
    ],
    [
      VERDICT.MODERATE_REJECTION_RISK,
      'bg-orange-100 text-amber-800',
      'text-amber-800',
      'storeReleaseReadiness.rejectionRiskChipMedium',
    ],
    [
      VERDICT.LOW_REJECTION_RISK,
      'bg-blue-100 text-blue-800',
      'text-blue-800',
      'storeReleaseReadiness.rejectionRiskChipLow',
    ],
  ] as const)(
    'gives verdict %s its colours, towers and label',
    (verdict, chipClassName, textColour, labelKey) => {
      const meta = verdictMeta(verdict);

      expect(meta).toMatchObject({ chipClassName, textColour, labelKey, hasVerdictNote: true });
      expect(meta.SmallTower).not.toBeNull();
      expect(meta.BigTower).toBeDefined();
    }
  );

  it('shows a pending verdict without a small tower', () => {
    expect(verdictMeta(ENUMS.STORE_RELEASE_VERDICT.UNKNOWN)).toMatchObject({
      chipClassName: 'bg-neutral-250 text-foreground',
      textColour: 'text-foreground',
      SmallTower: null,
      hasVerdictNote: false,
      labelKey: 'storeReleaseReadiness.riskAnalysisPendingChip',
    });
  });
});

describe('summary loading', () => {
  it.each([
    [STATUS.IN_PROGRESS, true, true],
    [STATUS.PARTIAL, false, true],
    [STATUS.COMPLETED, false, false],
    [STATUS.FAILED, false, false],
    [STATUS.NOT_STARTED, false, false],
  ] as const)('reads status %s as bar %s and rows %s', (status, bar, rows) => {
    expect(summaryLoading({ status })).toBe(bar);
    expect(summaryRowLoading({ status })).toBe(rows);
  });
});

describe('formatScanDate', () => {
  it('writes a date as month, day and year', () => {
    const date = faker.date.past();

    expect(formatScanDate(date)).toBe(dayjs(date).format('MMM DD, YYYY'));
  });

  it('writes a dash for a missing date', () => {
    expect(formatScanDate(null)).toBe('-');
  });
});

describe('scanPlatformIcon', () => {
  it('shows iOS for an iOS scan and Android for anything else', () => {
    expect(scanPlatformIcon(ENUMS.PLATFORM.IOS)).toBe(ENUMS.PLATFORM.IOS);
    expect(scanPlatformIcon(ENUMS.PLATFORM.ANDROID)).toBe(ENUMS.PLATFORM.ANDROID);
    expect(scanPlatformIcon(ENUMS.PLATFORM.WINDOWS)).toBe(ENUMS.PLATFORM.ANDROID);
  });
});
