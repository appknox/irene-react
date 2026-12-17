import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';

import {
  categoryOptions,
  filterRows,
  type AssessmentPolicyFilter,
  type AssessmentPolicyRow,
} from '@/features/store-release-readiness/utils/assessment';

import { AssessmentStatusFilter } from '@/features/store-release-readiness/components/assessment-status-filter';
import { AssessmentTable } from '@/features/store-release-readiness/components/assessment-table';
import { CategoryFilter } from '@/features/store-release-readiness/components/category-filter';
import { StatusPanel } from '@/features/store-release-readiness/components/status-panel';

type AssessmentResultsProps = {
  scanId: string;
  rows: AssessmentPolicyRow[];
  status: AssessmentPolicyFilter;
  categories: string[];
  onStatusChange: (status: AssessmentPolicyFilter) => void;
  onCategoriesChange: (categories: string[]) => void;
};

/**
 * A scan's checks under their heading, narrowed by category and outcome.
 *
 * The category filter shows only when the checks fall under some category. A
 * table narrowed to nothing says so in place of the table.
 *
 * @param props.scanId - The scan the checks belong to.
 * @param props.rows - Every check of the scan, sorted.
 * @param props.status - The outcome the table is narrowed to.
 * @param props.categories - The categories it is narrowed to.
 * @param props.onStatusChange - Called with the outcome chosen.
 * @param props.onCategoriesChange - Called with the categories chosen.
 */
export function AssessmentResults({
  scanId,
  rows,
  status,
  categories,
  onStatusChange,
  onCategoriesChange,
}: Readonly<AssessmentResultsProps>) {
  const options = categoryOptions(rows);

  /* A category the URL names that this scan's checks do not fall under is ignored. */
  const chosen = categories.filter((category) => options.includes(category));
  const shownRows = filterRows(rows, status, chosen);

  return (
    <div className="flex w-full flex-col">
      <div
        className="
          box-border flex w-full flex-wrap items-center justify-between gap-2.5 rounded-xs border
          border-border bg-background p-3.5
        "
        data-test-store-release-readiness-scan-results-assessment
      >
        <AkTypography
          tag="h2"
          fontWeight="bold"
          data-test-store-release-readiness-scan-results-assessment-heading
        >
          {akMT('storeReleaseReadiness.assessmentResults')}
        </AkTypography>

        <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-3.5">
          {options.length > 0 && (
            <div
              className="max-w-full min-w-0 flex-[0_1_auto]"
              data-test-select-category-filter-container
            >
              <CategoryFilter options={options} selected={chosen} onChange={onCategoriesChange} />
            </div>
          )}

          <div className="max-w-full min-w-0 flex-[0_1_auto]" data-test-select-scan-type-container>
            <AssessmentStatusFilter value={status} onChange={onStatusChange} />
          </div>
        </div>
      </div>

      {rows.length > 0 && shownRows.length === 0 ? (
        <StatusPanel
          heading={akMT('storeReleaseReadiness.assessmentTryAdjustingFilters')}
          description={akMT('storeReleaseReadiness.assessmentFilteredEmptyDescription')}
          illustration={<NoResult aria-hidden />}
          data-test-store-release-readiness-scan-results-assessment-filtered-empty
        />
      ) : (
        <AssessmentTable scanId={scanId} rows={shownRows} />
      )}
    </div>
  );
}
