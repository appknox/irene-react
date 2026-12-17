import { ENUMS } from '@irene/enums';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

import type {
  StoreReleaseReadinessFinding,
  StoreReleaseReadinessScanFinding,
} from '@irene/api/services/store-release-readiness';

/** How one check of a scan came out. */
export type AssessmentPolicyRowStatus = 'failed' | 'passed' | 'untested';

/** What the assessment table is narrowed to: one outcome, or every one. */
export type AssessmentPolicyFilter = 'all' | AssessmentPolicyRowStatus;

/** How a failed check is rated, where it is rated at all. */
export type AssessmentSeverity = 'blocker' | 'warning';

/** How an outcome is shown: its name and the dot it is keyed by. */
interface OutcomeDisplay {
  labelKey: AssessmentPolicyRowStatus;
  dot: string;
}

/**
 * How a severity is shown: its name, its icon, the colour the icon takes in a
 * scan's counts, and the colour its chip's icon and label take in the
 * assessment table, which the design draws in the failed red.
 */
interface SeverityDisplay {
  labelKey: 'storeReleaseReadiness.summaryBlocker' | 'storeReleaseReadiness.summaryWarning';
  icon: IconName;
  colour: string;
  chipColour: string;
}

/**
 * How every outcome and severity is shown, wherever the screens show one: the
 * summary on a card, the scan's details, the assessment table, its status
 * filter and the progress bar all read from here.
 */
export const ASSESSMENT_STATUS_DISPLAY: Record<AssessmentPolicyRowStatus, OutcomeDisplay> &
  Record<AssessmentSeverity, SeverityDisplay> = {
  failed: { labelKey: 'failed', dot: cn('bg-crimson-500') },
  passed: { labelKey: 'passed', dot: cn('bg-emerald-500') },
  untested: { labelKey: 'untested', dot: cn('bg-neutral-300') },
  blocker: {
    labelKey: 'storeReleaseReadiness.summaryBlocker',
    icon: 'material-symbols:block-outline',
    colour: cn('text-danger'),
    chipColour: cn('text-crimson-500'),
  },
  warning: {
    labelKey: 'storeReleaseReadiness.summaryWarning',
    icon: 'material-symbols:warning',
    colour: cn('text-danger'),
    chipColour: cn('text-crimson-500'),
  },
};

/** One check of a scan, as the assessment table lists it. */
export interface AssessmentPolicyRow {
  id: string;
  categoryLabel?: string;
  titleLabel?: string;
  status: AssessmentPolicyRowStatus;
  severity?: StoreReleaseReadinessScanFinding['severity'];
  isOverridden?: boolean;
}

/**
 * How a finding came out: passed, failed, or untested where it has no result.
 *
 * @param passed - The finding's `passed` flag.
 * @returns The outcome.
 */
const statusOf = (passed: boolean | null): AssessmentPolicyRowStatus => {
  if (passed === true) {
    return 'passed';
  }

  return passed === false ? 'failed' : 'untested';
};

/** Where each severity of a failed check sits among the failed ones; an unrated check follows them. */
const FAILED_ORDER = { blocker: 0, warning: 1, unrated: 2 } as const;

/**
 * The group a row belongs to in the table's order: failed blockers, failed
 * warnings, other failed checks, overridden checks, passed checks, then those
 * not tested.
 *
 * @param row - The row.
 * @returns Its group, lower first.
 */
const groupOf = (row: AssessmentPolicyRow) => {
  if (row.status === 'failed') {
    const rated =
      row.severity === ENUMS.STORE_RELEASE_FINDING_SEVERITY.BLOCKER ? 'blocker' : 'warning';

    return FAILED_ORDER[row.severity === undefined ? 'unrated' : rated];
  }

  if (row.status === 'passed') {
    return row.isOverridden ? 3 : 4;
  }

  return 5;
};

/**
 * Orders two rows by their group, then by id.
 *
 * @param a - One row.
 * @param b - The other.
 * @returns Negative where `a` comes first.
 */
const compareRows = (a: AssessmentPolicyRow, b: AssessmentPolicyRow) =>
  groupOf(a) - groupOf(b) || Number(a.id) - Number(b.id);

/** What a row is read from, which a scan's finding and a finding read on its own both carry. */
type AssessedFinding = Pick<
  StoreReleaseReadinessFinding,
  'id' | 'category' | 'title' | 'passed' | 'severity' | 'isOverridden'
>;

/**
 * One finding as a row: its outcome read from `passed`, with its category,
 * title, severity and whether it was overridden.
 *
 * @param finding - The finding.
 * @returns The row.
 */
export const toAssessmentRow = (finding: AssessedFinding): AssessmentPolicyRow => ({
  id: String(finding.id),
  categoryLabel: finding.category,
  titleLabel: finding.title,
  status: statusOf(finding.passed),
  severity: finding.severity,
  isOverridden: finding.isOverridden,
});

/**
 * The rows of a scan's assessment table: failed blockers, failed warnings,
 * overridden, passed, then untested.
 *
 * @param findings - The scan's findings, absent until its detail is read.
 * @returns The rows, sorted.
 */
export function toAssessmentRows(
  findings: StoreReleaseReadinessScanFinding[] | undefined
): AssessmentPolicyRow[] {
  if (!findings?.length) {
    return [];
  }

  return findings.map(toAssessmentRow).sort(compareRows);
}

/**
 * The categories the rows fall under, once each and in alphabetical order.
 *
 * @param rows - The table's rows.
 * @returns The category names; a row without one counts as an empty name.
 */
export function categoryOptions(rows: AssessmentPolicyRow[]): string[] {
  const labels = rows.map((row) => row.categoryLabel ?? '');

  return [...new Set(labels)].sort((a, b) => a.localeCompare(b));
}

/**
 * The rows that match the outcome and categories chosen.
 *
 * @param rows - The table's rows.
 * @param status - The outcome to keep, or `all`.
 * @param categories - The categories to keep; none chosen keeps every row.
 * @returns The rows kept, in their order.
 */
export function filterRows(
  rows: AssessmentPolicyRow[],
  status: AssessmentPolicyFilter,
  categories: string[]
): AssessmentPolicyRow[] {
  const byStatus = status === 'all' ? rows : rows.filter((row) => row.status === status);

  if (categories.length === 0) {
    return byStatus;
  }

  const chosen = new Set(categories);

  /* A row without a category is kept out once any category is chosen. */
  return byStatus.filter((row) => row.categoryLabel != null && chosen.has(row.categoryLabel));
}

/**
 * The severity a check's chip shows: blocker or warning for a failed check
 * that is rated, nothing for any other. It reads the row alone, so it holds
 * wherever the row is sorted to.
 *
 * @param row - The check.
 * @returns Its severity, or null.
 */
export function failedSeverityOf(row: AssessmentPolicyRow): AssessmentSeverity | null {
  if (row.status !== 'failed') {
    return null;
  }

  if (row.severity === ENUMS.STORE_RELEASE_FINDING_SEVERITY.BLOCKER) {
    return 'blocker';
  }

  return row.severity === ENUMS.STORE_RELEASE_FINDING_SEVERITY.WARNING ? 'warning' : null;
}
