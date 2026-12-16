import dayjs from 'dayjs';
import type { ComponentType, SVGProps } from 'react';

import { ENUMS } from '@irene/enums';
import { cn } from '@irene/ui/cn';
import HighRiskTowerBig from '@irene/ui/svgs/high-risk-tower-big.svg?react';
import HighRiskTower from '@irene/ui/svgs/high-risk-tower.svg?react';
import LowRiskTowerBig from '@irene/ui/svgs/low-risk-tower-big.svg?react';
import LowRiskTower from '@irene/ui/svgs/low-risk-tower.svg?react';
import MediumRiskTowerBig from '@irene/ui/svgs/medium-risk-tower-big.svg?react';
import MediumRiskTower from '@irene/ui/svgs/medium-risk-tower.svg?react';
import NotStartedTower from '@irene/ui/svgs/not-started-tower.svg?react';
import type { StoreReleaseReadinessScan } from '@irene/api/services/store-release-readiness';
import type { AkProgressBarSegment } from '@irene/ui/ak-progress-bar';
import type { IconName } from '@irene/ui/icons/sets';

import { ASSESSMENT_STATUS_DISPLAY } from '@/features/store-release-readiness/utils/assessment';

const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;
const VERDICT = ENUMS.STORE_RELEASE_VERDICT;

/** The values a scan's status, verdict and platform take, as the scan types them. */
type ScanStatus = StoreReleaseReadinessScan['status'];
type Verdict = StoreReleaseReadinessScan['verdict'];
type ScanPlatform = StoreReleaseReadinessScan['platform'];

/** An illustration imported as a component. */
type Svg = ComponentType<SVGProps<SVGSVGElement>>;

/** How a scan's status is shown: what it is called, its icon and the icon's colour class. */
export interface ScanStatusMeta {
  labelKey:
    'failed' | 'completed' | 'storeReleaseReadiness.partialStatus' | 'inProgress' | 'notStarted';
  icon: IconName;
  colour: string;
}

/**
 * How a verdict is shown: the chip's tint and text colour, its towers, the
 * colour of the risk text on a scan's page, its label, and whether it carries the note that it is a risk
 * indicator rather than a prediction.
 */
export interface VerdictMeta {
  hasVerdictNote: boolean;
  chipClassName: string;
  textColour: string;
  SmallTower: Svg | null;
  BigTower: Svg;
  labelKey:
    | 'storeReleaseReadiness.rejectionRiskChipHigh'
    | 'storeReleaseReadiness.rejectionRiskChipMedium'
    | 'storeReleaseReadiness.rejectionRiskChipLow'
    | 'storeReleaseReadiness.riskAnalysisPendingChip';
}

/**
 * How a scan's status is shown.
 *
 * A card marks a running scan with a green check beside its spinner, while the
 * scan's own summary marks it with a blue hourglass; both are kept as they were
 * designed. Any status not listed reads as not started.
 *
 * @param status - The scan's status.
 * @param variant - `card` on the list, `summary` on the scan's own page.
 * @returns The label key, icon and colour class.
 */
export function scanStatusMeta(status: ScanStatus, variant: 'card' | 'summary'): ScanStatusMeta {
  switch (status) {
    case STATUS.FAILED:
      return { labelKey: 'failed', icon: 'material-symbols:cancel', colour: cn('text-danger') };

    case STATUS.COMPLETED:
      return {
        labelKey: 'completed',
        icon: 'material-symbols:check-circle',
        colour: cn('text-success'),
      };

    case STATUS.PARTIAL:
      return {
        labelKey: 'storeReleaseReadiness.partialStatus',
        icon: 'material-symbols:hourglass-top',
        colour: cn('text-warning'),
      };

    case STATUS.IN_PROGRESS:
      return variant === 'card'
        ? {
            labelKey: 'inProgress',
            icon: 'material-symbols:check-circle',
            colour: cn('text-success'),
          }
        : {
            labelKey: 'inProgress',
            icon: 'material-symbols:hourglass-top',
            colour: cn('text-info'),
          };

    default:
      return {
        labelKey: 'notStarted',
        icon: 'material-symbols:do-not-disturb-on',
        colour: cn('text-foreground-muted'),
      };
  }
}

/**
 * How a verdict is shown. A scan with no verdict yet reads as pending, and
 * only a high, moderate or low verdict carries the note.
 *
 * @param verdict - The scan's verdict.
 * @returns The chip and text colour classes, towers, label key and whether it carries the note.
 */
export function verdictMeta(verdict: Verdict): VerdictMeta {
  switch (verdict) {
    case VERDICT.HIGH_REJECTION_RISK:
      return {
        chipClassName: cn('bg-crimson-50 text-red-800'),
        hasVerdictNote: true,
        textColour: cn('text-danger'),
        SmallTower: HighRiskTower,
        BigTower: HighRiskTowerBig,
        labelKey: 'storeReleaseReadiness.rejectionRiskChipHigh',
      };

    case VERDICT.MODERATE_REJECTION_RISK:
      return {
        chipClassName: cn('bg-orange-100 text-amber-800'),
        hasVerdictNote: true,
        textColour: cn('text-amber-800'),
        SmallTower: MediumRiskTower,
        BigTower: MediumRiskTowerBig,
        labelKey: 'storeReleaseReadiness.rejectionRiskChipMedium',
      };

    case VERDICT.LOW_REJECTION_RISK:
      return {
        chipClassName: cn('bg-blue-100 text-blue-800'),
        hasVerdictNote: true,
        textColour: cn('text-blue-800'),
        SmallTower: LowRiskTower,
        BigTower: LowRiskTowerBig,
        labelKey: 'storeReleaseReadiness.rejectionRiskChipLow',
      };

    default:
      return {
        chipClassName: cn('bg-neutral-250 text-foreground'),
        hasVerdictNote: false,
        textColour: cn('text-foreground'),
        SmallTower: null,
        BigTower: NotStartedTower,
        labelKey: 'storeReleaseReadiness.riskAnalysisPendingChip',
      };
  }
}

/**
 * Whether a scan's progress bar is still filling, which is while it runs.
 *
 * @param scan - The scan.
 * @returns True while the scan is in progress.
 */
export const summaryLoading = (scan: Pick<StoreReleaseReadinessScan, 'status'>) =>
  scan.status === STATUS.IN_PROGRESS;

/**
 * Whether a scan's passed and untested counts are still to come, which is while
 * it runs and while only part of it has finished.
 *
 * @param scan - The scan.
 * @returns True while the scan is in progress or partial.
 */
export const summaryRowLoading = (scan: Pick<StoreReleaseReadinessScan, 'status'>) =>
  scan.status === STATUS.IN_PROGRESS || scan.status === STATUS.PARTIAL;

/**
 * Writes a scan's date as month, day and year.
 *
 * @param date - The date, or nothing where the scan has none.
 * @returns The date, or a dash for a missing one.
 */
export const formatScanDate = (date: Date | null) =>
  date ? dayjs(date).format('MMM DD, YYYY') : '-';

/**
 * The platform a scan's icon shows: iOS for an iOS scan, Android for any other.
 *
 * @param platform - The scan's platform.
 * @returns The platform to draw.
 */
export const scanPlatformIcon = (platform: ScanPlatform) =>
  platform === ENUMS.PLATFORM.IOS ? ENUMS.PLATFORM.IOS : ENUMS.PLATFORM.ANDROID;

/** The counts a scan's progress bar is drawn from. */
export interface SummaryProgressCounts {
  failed?: number;
  passed?: number;
  untested?: number;
  isLoading?: boolean;
}

/** The colour of each part of the progress bar. */
const SEGMENT_COLOUR = {
  failed: ASSESSMENT_STATUS_DISPLAY.failed.dot,
  passed: ASSESSMENT_STATUS_DISPLAY.passed.dot,
  untested: ASSESSMENT_STATUS_DISPLAY.untested.dot,
  loading: cn('bg-neutral-200'),
};

/**
 * A segment for each count above zero, in the order given.
 *
 * @param counts - The counts by part.
 * @returns The segments, sized by count.
 */
const countSegments = (
  counts: Partial<Record<'failed' | 'passed' | 'untested', number>>
): AkProgressBarSegment[] =>
  (Object.entries(counts) as ['failed' | 'passed' | 'untested', number][])
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({ key, count, className: SEGMENT_COLOUR[key] }));

/**
 * The parts of a scan's progress bar.
 *
 * A settled scan with no checks shows an all-untested bar. A running scan with
 * nothing settled shows one striped bar; one with some results shows them
 * beside a striped half, since the rest is still to come.
 *
 * @param counts - The failed, passed and untested counts, and whether the scan is running.
 * @returns The segments to draw.
 */
export function summaryProgressSegments({
  failed = 0,
  passed = 0,
  untested = 0,
  isLoading = false,
}: SummaryProgressCounts): AkProgressBarSegment[] {
  const settledTotal = failed + passed;

  if (!isLoading) {
    if (settledTotal + untested === 0) {
      return [{ key: 'untested', share: 100, className: SEGMENT_COLOUR.untested }];
    }

    return countSegments({ failed, passed, untested });
  }

  if (settledTotal === 0) {
    return [{ key: 'loading', share: 100, striped: true, className: SEGMENT_COLOUR.loading }];
  }

  return [
    ...countSegments({ failed, passed }),
    { key: 'loading', share: 50, striped: true, className: SEGMENT_COLOUR.loading },
  ];
}
