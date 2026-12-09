import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { getScanTypeIcon, ROW_GRID, type RankedIssue } from './describe-issues';

/**
 * The column names, above the ranking.
 *
 * Hidden from a screen reader: a list of rows is read row by row, and the
 * headings would be announced as a sixth row of content before the first issue.
 */
export function IssueTableHeader() {
  return (
    <div
      className={cn(ROW_GRID, 'border-b border-divider-strong bg-background-subtle px-5 py-2.5')}
      aria-hidden="true"
      data-test-issue-table-header
    >
      <HeaderCell label="#" />

      <HeaderCell label={akMT('analyticsModule.issue')} />

      <HeaderCell label={akMT('analyticsModule.scanType')} className="max-lg:hidden" />

      <HeaderCell label={akMT('analyticsModule.filesAffected')} className="max-lg:hidden" />

      <HeaderCell label={akMT('files')} className="text-right max-lg:col-start-3" />
    </div>
  );
}

/**
 * One column name.
 *
 * @param props.label - What the column holds.
 * @param props.className - Where it sits once the row narrows.
 */
function HeaderCell({ label, className }: Readonly<{ label: string; className?: string }>) {
  return (
    <AkTypography
      variant="body2"
      fontWeight="bold"
      color="textSecondary"
      className={cn('truncate', className)}
    >
      {label}
    </AkTypography>
  );
}

/**
 * One vulnerability's place in the ranking.
 *
 * The bar is drawn against the commonest issue in what is shown rather than
 * against the total, so the top row fills its track and every other row is read
 * as a share of it. Every kind of scan that finds the vulnerability is chipped,
 * because a vulnerability the catalogue files under two is found by both.
 *
 * @param props.issue - The issue the row is drawn from.
 * @param props.largestCount - What the bar is measured against.
 */
export function IssueRow({
  issue,
  largestCount,
}: Readonly<{ issue: RankedIssue; largestCount: number }>) {
  const barWidth = largestCount > 0 ? (issue.count / largestCount) * 100 : 0;

  return (
    <li
      className={cn(
        ROW_GRID,
        'border-t border-border px-5 py-3.5 first:border-t-0 hover:bg-background-subtle'
      )}
      data-test-issue-row
    >
      <AkTypography variant="body2" color="textSecondary" className="tabular-nums">
        {issue.rank}
      </AkTypography>

      <AkTypography
        variant="body1"
        fontWeight="medium"
        className="truncate"
        title={issue.name}
        data-test-issue-name
      >
        {issue.name}
      </AkTypography>

      <div className="flex min-w-0 flex-wrap items-center gap-1 max-lg:hidden">
        {issue.scanTypes.map((scanType) => (
          <AkChip
            key={scanType}
            variant="semi-filled"
            color="info"
            size="small"
            icon={<AkIcon name={getScanTypeIcon(scanType)} />}
            label={scanType}
            labelClassName="truncate"
            data-test-issue-scan-type
          />
        ))}
      </div>

      <span className="h-2 w-full rounded-full bg-divider-strong max-lg:hidden">
        <span
          className="block h-full rounded-full bg-chart-bar"
          style={{ width: `${barWidth}%` }}
          data-test-issue-bar
        />
      </span>

      <AkTypography
        variant="body1"
        fontWeight="bold"
        className="text-right tabular-nums max-lg:col-start-3"
        data-test-issue-count
      >
        {issue.count.toLocaleString()}
      </AkTypography>
    </li>
  );
}
