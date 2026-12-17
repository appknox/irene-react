import {
  ASSESSMENT_STATUS_DISPLAY,
  failedSeverityOf,
  type AssessmentPolicyRow,
} from '@/features/store-release-readiness/utils/assessment';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { cn } from '@irene/ui/cn';

type AssessmentStatusCellProps = {
  row: AssessmentPolicyRow;
  showOverriddenEditIcon?: boolean;
};

/**
 * The coloured dot an outcome is keyed by.
 *
 * @param props.colour - The dot's colour class.
 */
function Dot({ colour }: Readonly<{ colour: string }>) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', colour)} aria-hidden />;
}

/**
 * The blocker or warning chip beside a failed check; nothing for any other.
 *
 * @param props.row - The check.
 */
function SeverityChip({ row }: Readonly<{ row: AssessmentPolicyRow }>) {
  const severity = failedSeverityOf(row);

  if (!severity) {
    return null;
  }

  const display = ASSESSMENT_STATUS_DISPLAY[severity];

  return (
    <AkChip
      variant="outlined"
      color="default"
      size="small"
      fontWeight="medium"
      labelClassName={display.chipColour}
      icon={<AkIcon name={display.icon} className={cn('size-3.25', display.chipColour)} />}
      label={akMT(display.labelKey)}
      data-test-store-release-readiness-assessment-severity={row.id}
    />
  );
}

/**
 * The passed chip, marking a check overridden to pass either with the edit
 * icon or as failed turned passed.
 *
 * @param props.row - The check.
 * @param props.showOverriddenEditIcon - Picks the edit icon over "Failed → Passed".
 */
function PassedChip({
  row,
  showOverriddenEditIcon,
}: Readonly<Required<AssessmentStatusCellProps>>) {
  const isOverridden = Boolean(row.isOverridden);
  const showsFailedToPass = isOverridden && !showOverriddenEditIcon;
  const { failed, passed } = ASSESSMENT_STATUS_DISPLAY;

  return (
    <AkChip
      variant="outlined"
      color="default"
      size="small"
      icon={<Dot colour={showsFailedToPass ? failed.dot : passed.dot} />}
      label={
        <span className="inline-flex items-center gap-1">
          {showsFailedToPass && (
            <span className="inline-flex items-center gap-1">
              <span>{akMT('failed')}</span>

              <AkIcon
                name="material-symbols:arrow-right-alt"
                className="size-4 text-foreground-muted"
                data-test-store-release-readiness-assessment-status-failed-to-pass-icon
              />

              <Dot colour={passed.dot} />
            </span>
          )}

          <span>{akMT('passed')}</span>

          {isOverridden && showOverriddenEditIcon && (
            <AkIcon
              name="material-symbols:edit"
              className="size-4"
              data-test-store-release-readiness-assessment-status-overridden-edit-icon
            />
          )}
        </span>
      }
      data-test-store-release-readiness-assessment-status="passed"
    />
  );
}

/**
 * A check's outcome as a chip: failed with its blocker or warning chip beside
 * it, passed, or untested.
 *
 * @param props.row - The check.
 * @param props.showOverriddenEditIcon - Marks a check overridden to pass with the edit icon;
 * when off, shows "Failed → Passed" instead.
 */
export function AssessmentStatusCell({
  row,
  showOverriddenEditIcon = true,
}: Readonly<AssessmentStatusCellProps>) {
  const { failed, untested } = ASSESSMENT_STATUS_DISPLAY;

  return (
    <div
      className="flex w-full justify-end gap-1.75"
      data-test-store-release-readiness-assessment-status-cell={row.id}
    >
      <SeverityChip row={row} />

      {row.status === 'failed' && (
        <AkChip
          variant="outlined"
          color="default"
          size="small"
          icon={<Dot colour={failed.dot} />}
          label={akMT(failed.labelKey)}
          data-test-store-release-readiness-assessment-status="failed"
        />
      )}

      {row.status === 'passed' && (
        <PassedChip row={row} showOverriddenEditIcon={showOverriddenEditIcon} />
      )}

      {row.status === 'untested' && (
        <AkChip
          variant="outlined"
          color="default"
          size="small"
          icon={<Dot colour={untested.dot} />}
          label={akMT(untested.labelKey)}
          data-test-store-release-readiness-assessment-status="untested"
        />
      )}
    </div>
  );
}
