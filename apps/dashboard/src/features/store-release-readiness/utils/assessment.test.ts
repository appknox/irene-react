import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import {
  transformStoreReleaseReadinessFinding,
  transformStoreReleaseReadinessScan,
} from '@irene/api/utils/transforms';

import { ENUMS } from '@irene/enums';
import type { ApiStoreReleaseReadinessScanFinding } from '@irene/api/services/store-release-readiness';

import {
  ASSESSMENT_STATUS_DISPLAY,
  categoryOptions,
  failedSeverityOf,
  filterRows,
  toAssessmentRow,
  toAssessmentRows,
  type AssessmentPolicyRow,
} from '@/features/store-release-readiness/utils/assessment';

import {
  buildStoreReleaseReadinessFinding,
  buildStoreReleaseReadinessScan,
  buildStoreReleaseReadinessScanFinding,
} from '@tests/factories';

const SEVERITY = ENUMS.STORE_RELEASE_FINDING_SEVERITY;

/** The findings as the scan's page reads them, from the server's shape. */
const findingsOf = (findings: ApiStoreReleaseReadinessScanFinding[]) =>
  transformStoreReleaseReadinessScan(buildStoreReleaseReadinessScan({ findings })).findings;

/** A row with a category and an outcome, the rest generated. */
const buildRow = (overrides: Partial<AssessmentPolicyRow> = {}): AssessmentPolicyRow => ({
  id: String(faker.number.int({ min: 1, max: 9999 })),
  categoryLabel: faker.lorem.word(),
  titleLabel: faker.lorem.words(3),
  status: faker.helpers.arrayElement(['failed', 'passed', 'untested'] as const),
  severity: faker.helpers.arrayElement(SEVERITY.BASE_VALUES),
  isOverridden: false,
  ...overrides,
});

describe('toAssessmentRows', () => {
  it('has no rows for a scan without findings', () => {
    expect(toAssessmentRows(undefined)).toEqual([]);
    expect(toAssessmentRows([])).toEqual([]);
  });

  it('reads a finding into a row', () => {
    const finding = buildStoreReleaseReadinessScanFinding({ passed: true, is_overridden: true });

    expect(toAssessmentRows(findingsOf([finding]))).toEqual([
      {
        id: String(finding.id),
        categoryLabel: finding.category,
        titleLabel: finding.title,
        status: 'passed',
        severity: finding.severity,
        isOverridden: true,
      },
    ]);
  });

  it('reads passed as passed, not passed as failed and no result as untested', () => {
    const rows = toAssessmentRows(
      findingsOf([
        buildStoreReleaseReadinessScanFinding({ id: 1, passed: null }),
        buildStoreReleaseReadinessScanFinding({ id: 2, passed: true }),
        buildStoreReleaseReadinessScanFinding({ id: 3, passed: false }),
      ])
    );

    expect(rows.map(({ id, status }) => ({ id, status }))).toEqual([
      { id: '3', status: 'failed' },
      { id: '2', status: 'passed' },
      { id: '1', status: 'untested' },
    ]);
  });

  it('puts blockers before warnings, and the lower id first among equals', () => {
    const rows = toAssessmentRows(
      findingsOf([
        buildStoreReleaseReadinessScanFinding({ id: 9, passed: false, severity: SEVERITY.WARNING }),
        buildStoreReleaseReadinessScanFinding({ id: 7, passed: false, severity: SEVERITY.BLOCKER }),
        buildStoreReleaseReadinessScanFinding({ id: 4, passed: false, severity: SEVERITY.WARNING }),
      ])
    );

    expect(rows.map((row) => row.id)).toEqual(['7', '4', '9']);
  });

  it('puts a finding the server sent without a severity after the rated ones', () => {
    const rows = toAssessmentRows(
      findingsOf([
        buildStoreReleaseReadinessScanFinding({ id: 2, passed: false, severity: undefined }),
        buildStoreReleaseReadinessScanFinding({ id: 5, passed: false, severity: SEVERITY.WARNING }),
      ])
    );

    expect(rows.map((row) => row.id)).toEqual(['5', '2']);
  });
});

describe('toAssessmentRows order', () => {
  it('puts blockers, then warnings, then overridden, then passed, then untested', () => {
    const untested = buildStoreReleaseReadinessScanFinding({ id: 1, passed: null });

    const passed = buildStoreReleaseReadinessScanFinding({
      id: 2,
      passed: true,
      is_overridden: false,
    });

    const overridden = buildStoreReleaseReadinessScanFinding({
      id: 3,
      passed: true,
      is_overridden: true,
    });

    const unrated = buildStoreReleaseReadinessScanFinding({
      id: 4,
      passed: false,
      severity: undefined,
    });

    const warning = buildStoreReleaseReadinessScanFinding({
      id: 5,
      passed: false,
      severity: SEVERITY.WARNING,
    });

    const blocker = buildStoreReleaseReadinessScanFinding({
      id: 6,
      passed: false,
      severity: SEVERITY.BLOCKER,
    });

    const rows = toAssessmentRows(
      findingsOf([untested, passed, overridden, unrated, warning, blocker])
    );

    expect(rows.map((row) => row.id)).toEqual(
      [blocker, warning, unrated, overridden, passed, untested].map((finding) => String(finding.id))
    );
  });

  it('breaks ties inside the overridden and passed groups by id', () => {
    const rows = toAssessmentRows(
      findingsOf([
        buildStoreReleaseReadinessScanFinding({ id: 9, passed: true, is_overridden: true }),
        buildStoreReleaseReadinessScanFinding({ id: 8, passed: true, is_overridden: false }),
        buildStoreReleaseReadinessScanFinding({ id: 7, passed: true, is_overridden: true }),
        buildStoreReleaseReadinessScanFinding({ id: 6, passed: true, is_overridden: false }),
      ])
    );

    expect(rows.map((row) => row.id)).toEqual(['7', '9', '6', '8']);
  });
});

describe('toAssessmentRows without severities', () => {
  it('orders findings the server sent without a severity by id', () => {
    const rows = toAssessmentRows(
      findingsOf([
        buildStoreReleaseReadinessScanFinding({ id: 8, passed: false, severity: undefined }),
        buildStoreReleaseReadinessScanFinding({ id: 3, passed: false, severity: undefined }),
        buildStoreReleaseReadinessScanFinding({ id: 5, passed: false, severity: SEVERITY.BLOCKER }),
      ])
    );

    expect(rows.map((row) => row.id)).toEqual(['5', '3', '8']);
  });
});

describe('categoryOptions', () => {
  it('lists each category once, alphabetically', () => {
    const [first, second] = ['alpha', 'beta'];

    expect(
      categoryOptions([
        buildRow({ categoryLabel: second }),
        buildRow({ categoryLabel: first }),
        buildRow({ categoryLabel: second }),
      ])
    ).toEqual([first, second]);
  });

  it('counts a row without a category as an empty name', () => {
    expect(categoryOptions([buildRow({ categoryLabel: undefined })])).toEqual(['']);
  });
});

describe('filterRows', () => {
  const failed = buildRow({ status: 'failed', categoryLabel: 'alpha' });
  const passed = buildRow({ status: 'passed', categoryLabel: 'beta' });
  const untested = buildRow({ status: 'untested', categoryLabel: 'alpha' });
  const uncategorised = buildRow({ status: 'failed', categoryLabel: undefined });
  const rows = [failed, passed, untested, uncategorised];

  it('keeps every row with nothing chosen', () => {
    expect(filterRows(rows, 'all', [])).toEqual(rows);
  });

  it('keeps the rows of the outcome chosen', () => {
    expect(filterRows(rows, 'failed', [])).toEqual([failed, uncategorised]);
    expect(filterRows(rows, 'passed', [])).toEqual([passed]);
  });

  it('keeps the rows of the categories chosen, leaving out a row without one', () => {
    expect(filterRows(rows, 'all', ['alpha'])).toEqual([failed, untested]);
  });

  it('applies both at once', () => {
    expect(filterRows(rows, 'untested', ['alpha', 'beta'])).toEqual([untested]);
  });
});

describe('toAssessmentRow', () => {
  it.each([
    [true, 'passed'],
    [false, 'failed'],
    [null, 'untested'],
  ] as const)('reads a finding read on its own with passed %s as %s', (passed, status) => {
    const finding = transformStoreReleaseReadinessFinding(
      buildStoreReleaseReadinessFinding({ passed, is_overridden: faker.datatype.boolean() })
    );

    expect(toAssessmentRow(finding)).toEqual({
      id: String(finding.id),
      categoryLabel: finding.category,
      titleLabel: finding.title,
      status,
      severity: finding.severity,
      isOverridden: finding.isOverridden,
    });
  });
});

describe('ASSESSMENT_STATUS_DISPLAY', () => {
  it('keys each outcome by a dot and each severity by an icon', () => {
    expect(ASSESSMENT_STATUS_DISPLAY).toEqual({
      failed: { labelKey: 'failed', dot: 'bg-crimson-500' },
      passed: { labelKey: 'passed', dot: 'bg-emerald-500' },
      untested: { labelKey: 'untested', dot: 'bg-neutral-300' },
      blocker: {
        labelKey: 'storeReleaseReadiness.summaryBlocker',
        icon: 'material-symbols:block-outline',
        colour: 'text-danger',
        chipColour: 'text-crimson-500',
      },
      warning: {
        labelKey: 'storeReleaseReadiness.summaryWarning',
        icon: 'material-symbols:warning',
        colour: 'text-danger',
        chipColour: 'text-crimson-500',
      },
    });
  });
});

describe('failedSeverityOf', () => {
  /** A row with these values, the rest generated. */
  const rowWith = (overrides: Partial<AssessmentPolicyRow>): AssessmentPolicyRow => ({
    id: String(faker.number.int({ min: 1, max: 9999 })),
    status: 'failed',
    ...overrides,
  });

  it.each([
    ['a failed blocker', rowWith({ severity: SEVERITY.BLOCKER }), 'blocker'],
    ['a failed warning', rowWith({ severity: SEVERITY.WARNING }), 'warning'],
    ['a failed check with no rating', rowWith({ severity: undefined }), null],
    ['a passed blocker', rowWith({ status: 'passed', severity: SEVERITY.BLOCKER }), null],
    ['an untested warning', rowWith({ status: 'untested', severity: SEVERITY.WARNING }), null],
  ])('reads %s from the row alone, wherever it sits in the order', (_label, row, expected) => {
    expect(failedSeverityOf(row)).toBe(expected);
  });
});
