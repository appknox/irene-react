import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import {
  ASSESSMENT_FILTERS,
  scanResultsSearchSchema,
} from '@/features/store-release-readiness/schemas/scan-results-search';

import {
  ASSESSMENT_STATUS_DISPLAY,
  type AssessmentPolicyFilter,
} from '@/features/store-release-readiness/utils/assessment';

type AssessmentStatusFilterProps = {
  value: AssessmentPolicyFilter;
  onChange: (value: AssessmentPolicyFilter) => void;
};

/**
 * Narrows the assessment table to one outcome. Each option carries the dot its
 * outcome is shown with in the table; "All" leaves the dot's space empty.
 *
 * @param props.value - The outcome the table is narrowed to.
 * @param props.onChange - Called with the outcome chosen.
 */
export function AssessmentStatusFilter({ value, onChange }: Readonly<AssessmentStatusFilterProps>) {
  const options: Record<AssessmentPolicyFilter, { label: string; dot: string }> = {
    all: { label: akMT('all'), dot: cn('bg-transparent') },
    failed: { label: akMT('failed'), dot: ASSESSMENT_STATUS_DISPLAY.failed.dot },
    passed: { label: akMT('passed'), dot: ASSESSMENT_STATUS_DISPLAY.passed.dot },
    untested: { label: akMT('untested'), dot: ASSESSMENT_STATUS_DISPLAY.untested.dot },
  };

  return (
    <AkSelect
      value={value}
      /* The select offers only these outcomes; anything else reads as all. */
      onValueChange={(chosen) => onChange(scanResultsSearchSchema.shape.status.parse(chosen))}
    >
      <AkSelectTrigger
        className="
          h-8 w-auto max-w-full min-w-0 rounded-xs border-border px-2
          hover:border-border-strong
          [&>svg]:hidden
        "
        data-test-store-release-readiness-assessment-status-filter
        data-test-vulnerability-analysis-filterselect
      >
        <AkSelectValue>
          <span className="flex items-center gap-1">
            <span className="flex items-center gap-1.75">
              <AkIcon name="material-symbols:filter-list" className="size-4.5 text-primary" />

              <AkTypography tag="span" className="text-sm">
                {akMT('status')} -
              </AkTypography>
            </span>

            <AkTypography tag="span" fontWeight="medium" className="text-sm">
              {options[value].label}
            </AkTypography>
          </span>
        </AkSelectValue>
      </AkSelectTrigger>

      <AkSelectContent className="w-38.75 max-w-[calc(100vw-24px)] p-0 font-sans text-foreground">
        {ASSESSMENT_FILTERS.map((filter) => (
          <AkSelectItem
            key={filter}
            value={filter}
            className="
              rounded-none bg-background px-2.75 py-1.75
              focus:bg-hover-light
              *:data-[slot=select-item-indicator]:hidden
            "
          >
            <span className="flex w-full items-center justify-between gap-3.5">
              <span className="flex min-w-0 items-center gap-1.75">
                {/* The option itself carries the selection; the radio only shows it. */}
                <AkRadioGroup value={value} aria-hidden className="contents">
                  <AkRadio value={filter} tabIndex={-1} className="pointer-events-none" />
                </AkRadioGroup>

                <span className="truncate">{options[filter].label}</span>
              </span>

              <span
                className={cn('inline-block size-2 shrink-0 rounded-full', options[filter].dot)}
                aria-hidden
              />
            </span>
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}
