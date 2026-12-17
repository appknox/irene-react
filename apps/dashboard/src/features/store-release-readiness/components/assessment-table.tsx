import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useMemo, type KeyboardEvent, type MouseEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import { AssessmentStatusCell } from '@/features/store-release-readiness/components/assessment-status-cell';
import type { AssessmentPolicyRow } from '@/features/store-release-readiness/utils/assessment';

/** The page a finding opens on. */
const FINDING_ROUTE = '/dashboard/store-release-readiness/scan-results/$scanId/findings/$findingId';

type AssessmentTableProps = {
  scanId: string;
  rows: AssessmentPolicyRow[];
};

type PolicyCellProps = {
  scanId: string;
  row: AssessmentPolicyRow;
};

/**
 * A check's category and title, as a link to its finding so the browser opens
 * it in a new tab on a Ctrl or Cmd click.
 *
 * @param props.scanId - The scan the check belongs to.
 * @param props.row - The check.
 */
function PolicyCell({ scanId, row }: Readonly<PolicyCellProps>) {
  return (
    <Link
      to={FINDING_ROUTE}
      params={{ scanId, findingId: row.id }}
      className="flex w-full flex-col items-start gap-1 p-1.75 text-inherit no-underline"
      /* Enter on the focused link follows it; the row's own Enter would cancel the link's. */
      onKeyDown={(event) => event.stopPropagation()}
      data-test-store-release-readiness-assessment-policy-cell={row.id}
    >
      <AkTypography fontWeight="bold" color="textSecondary" className="text-sm uppercase">
        {row.categoryLabel}
      </AkTypography>

      <AkTypography color="textPrimary">{row.titleLabel}</AkTypography>
    </Link>
  );
}

const columnHelper = createAkTableColumns<AssessmentPolicyRow>();

/**
 * The checks of a scan, each opening its finding.
 *
 * A click on the policy is the link's own; a click anywhere else in the row
 * opens the finding too, in a new tab when Ctrl or Cmd is held.
 *
 * @param props.scanId - The scan the checks belong to.
 * @param props.rows - The checks to list.
 */
export function AssessmentTable({ scanId, rows }: Readonly<AssessmentTableProps>) {
  const navigate = useNavigate();
  const router = useRouter();

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'policy',
        header: () => akMT('storeReleaseReadiness.assessmentTablePolicy'),
        cell: ({ row }) => <PolicyCell scanId={scanId} row={row.original} />,
        meta: { width: '280px' },
      }),
      columnHelper.display({
        id: 'status',
        header: () => akMT('status'),
        cell: ({ row }) => <AssessmentStatusCell row={row.original} />,
        meta: { width: '160px', align: 'right' },
      }),
    ],
    [scanId]
  );

  const openFinding = (
    row: AssessmentPolicyRow,
    event: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>
  ) => {
    /* The link in the policy cell has already acted on a click that landed on it. */
    if (event.target instanceof Element && event.target.closest('a')) {
      return;
    }

    const params = { scanId, findingId: row.id };

    if (event.ctrlKey || event.metaKey) {
      window.open(router.buildLocation({ to: FINDING_ROUTE, params }).href, '_blank');

      return;
    }

    void navigate({ to: FINDING_ROUTE, params });
  };

  return (
    <AkTable
      columns={columns}
      data={rows}
      caption={akMT('storeReleaseReadiness.assessmentResults')}
      getRowId={(row) => row.id}
      getRowProps={(row) => ({
        'data-test-store-release-readiness-scan-results-assessment-row': row.id,
      })}
      hoverable
      onRowClick={openFinding}
      className="bg-background"
      data-test-store-release-readiness-scan-results-assessment-table
    />
  );
}
