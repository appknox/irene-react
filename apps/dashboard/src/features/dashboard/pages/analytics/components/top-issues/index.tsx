import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';

import { useOrganization } from '@/hooks/use-organization';
import { recentIssuesOptions } from '@/queries/analytics';
import { vulnerabilitiesOptions } from '@/queries/vulnerability';

import {
  countByScanType,
  describeIssues,
  filterByScanType,
  getLargestCount,
  rankIssues,
  sortIssues,
  type IssueOrder,
} from './describe-issues';

import { AnalyticsCard } from '../analytics-card';
import { AnalyticsEmpty } from '../analytics-empty';
import { IssuesSkeleton } from '../analytics-skeletons';
import { IssueFilters } from './issue-filters';
import { IssueRow, IssueTableHeader } from './issue-table';

/** How many rows the ranking shows before it is opened out. */
const COLLAPSED_ROWS = 5;

/**
 * The vulnerabilities found in the most files, the commonest first.
 *
 * A table rather than a bar chart: the names run long, the counts are read
 * exactly as often as they are compared, and a row of text is reachable by
 * keyboard and screen reader in a way a canvas is not. The endpoint returns
 * ids and counts alone, so the names and the kinds of scan that find them come
 * from the vulnerability catalogue the session already holds.
 */
export function TopIssues() {
  const organizationId = useOrganization().selectedId();
  const { data: issues, isPending } = useQuery(recentIssuesOptions(organizationId));
  const { data: vulnerabilities } = useQuery(vulnerabilitiesOptions());

  const [scanTypeFilter, setScanTypeFilter] = useState<string>();
  const [order, setOrder] = useState<IssueOrder>('files');
  const [showsAll, setShowsAll] = useState(false);

  const allIssues = useMemo(
    () => describeIssues(issues?.items ?? [], vulnerabilities),
    [issues, vulnerabilities]
  );

  const rankedIssues = useMemo(
    () => rankIssues(sortIssues(filterByScanType(allIssues, scanTypeFilter), order)),
    [allIssues, scanTypeFilter, order]
  );

  /* Counted off everything, so a filter never rewrites the number on the control that undoes it. */
  const scanTypeCounts = useMemo(() => countByScanType(allIssues), [allIssues]);

  const largestCount = getLargestCount(rankedIssues);
  const shownIssues = showsAll ? rankedIssues : rankedIssues.slice(0, COLLAPSED_ROWS);
  const opensOut = rankedIssues.length > COLLAPSED_ROWS;
  const hasIssues = allIssues.length > 0;

  /* A filter re-ranks the list, so what was opened out no longer answers to what is shown. */
  function filterScanType(scanType?: string) {
    setScanTypeFilter(scanType);
    setShowsAll(false);
  }

  return (
    <AnalyticsCard
      title={akMT('analyticsModule.mostFoundIssues')}
      subtitle={hasIssues ? akMT('analyticsModule.issuesRankedByFiles') : undefined}
      isFlush={hasIssues || isPending}
      actions={
        hasIssues && (
          <AkTypography
            variant="body1"
            color="textSecondary"
            className="whitespace-nowrap"
            aria-live="polite"
            data-test-issues-shown-count
          >
            {akMT('analyticsModule.showingOfTotal', {
              shown: shownIssues.length,
              total: rankedIssues.length,
            })}
          </AkTypography>
        )
      }
    >
      {isPending && <IssuesSkeleton />}

      {!isPending && !hasIssues && (
        <AnalyticsEmpty message={akMT('analyticsModule.noIssuesFound')} />
      )}

      {!isPending && hasIssues && (
        <div className="flex flex-col">
          <IssueFilters
            scanTypeCounts={scanTypeCounts}
            selectedScanType={scanTypeFilter}
            onScanTypeChange={filterScanType}
            order={order}
            onOrderChange={setOrder}
            totalIssues={allIssues.length}
          />

          {rankedIssues.length === 0 ? (
            <AnalyticsEmpty
              message={akMT('analyticsModule.noIssuesOfType', { type: scanTypeFilter ?? '' })}
            />
          ) : (
            <IssueTableHeader />
          )}

          <ol className="m-0 flex list-none flex-col p-0" data-test-issue-list>
            {shownIssues.map((issue) => (
              <IssueRow key={issue.name} issue={issue} largestCount={largestCount} />
            ))}
          </ol>

          {opensOut && (
            <div className="flex border-t border-border px-5 py-3">
              <AkButton
                variant="text"
                color="primary"
                onClick={() => setShowsAll(!showsAll)}
                aria-expanded={showsAll}
                className="h-auto px-0 text-base font-semibold"
                data-test-issues-toggle
              >
                {showsAll
                  ? akMT('analyticsModule.showTopOnly', { count: COLLAPSED_ROWS })
                  : akMT('analyticsModule.showAllIssues', { count: rankedIssues.length })}
              </AkButton>
            </div>
          )}
        </div>
      )}
    </AnalyticsCard>
  );
}
