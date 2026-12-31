import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useMemo, useState, type ComponentProps } from 'react';

import {
  RaspService,
  type ApiRaspCountedPage,
  type ApiRaspPageRequest,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';

import {
  raspPolicyActivityOptions,
  raspPolicyVersionsOptions,
} from '@/features/rasp/queries/app-policy';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';

import { usePolicyRequest } from '../use-policy-request';
import { activityColumns, versionColumns } from './history-columns';

/** How many rows a page may hold. */
const PAGE_SIZES = [10, 25, 50];

/** The page both lists open with. */
const FIRST_PAGE: ApiRaspPageRequest = { limit: 10, offset: 0 };

/** Props for `HistoryList`. */
interface HistoryListProps<Row extends object> {
  title: string;
  rowsLabel: string;
  emptyText: string;
  answer: UseQueryResult<ApiRaspCountedPage<Row>>;
  columns: ComponentProps<typeof AkTable<Row>>['columns'];
  getRowId: (row: Row) => string;
  page: ApiRaspPageRequest;
  onPage: (page: ApiRaspPageRequest) => void;
}

/** One list of the history, read and paged on its own. */
function HistoryList<Row extends object>({
  title,
  rowsLabel,
  emptyText,
  answer,
  columns,
  getRowId,
  page,
  onPage,
}: Readonly<HistoryListProps<Row>>) {
  const { data } = answer;

  return (
    <RaspPanel title={title}>
      {answer.isPending && (
        <div role="status">
          <span className="sr-only">{akMT('rasp.apps.policyTab.history.loading')}</span>

          <TableSkeleton columns={columns} caption={title} className="min-w-200" rows={3} />
        </div>
      )}

      {answer.isError && !data && (
        <RaspErrorState error={answer.error} onRetry={() => void answer.refetch()} />
      )}

      {data?.count === 0 && <RaspEmptyState title={emptyText} />}

      {data && data.count > 0 && (
        <>
          <AkTable
            columns={columns}
            data={data.items}
            caption={title}
            getRowId={getRowId}
            className="min-w-200"
          />

          <AkPagination
            className="mt-0 rounded-none"
            totalItems={data.count}
            limit={page.limit}
            offset={page.offset}
            itemPerPageOptions={PAGE_SIZES}
            tableItemLabel={rowsLabel}
            perPageLabel={akMT('recordPerPage')}
            onPageChange={onPage}
            onItemPerPageChange={({ limit }) => onPage({ limit, offset: 0 })}
          />
        </>
      )}
    </RaspPanel>
  );
}

/**
 * The versions of an app's policy with the way back to one of them, and what
 * was asked about the policy, also what was refused.
 *
 * @param props.appId - The app.
 * @param props.canChange - Whether the member may ask to roll back.
 */
export function PolicyHistory({
  appId,
  canChange,
}: Readonly<{ appId: string; canChange: boolean }>) {
  const organizationId = useRaspOrganizationId();
  const [versionsPage, setVersionsPage] = useState(FIRST_PAGE);
  const [activityPage, setActivityPage] = useState(FIRST_PAGE);
  const [asked, setAsked] = useState<number>();
  const versions = useQuery(raspPolicyVersionsOptions(organizationId, appId, versionsPage));
  const requests = useQuery(raspPolicyActivityOptions(organizationId, appId, activityPage));
  const columns = useMemo(() => versionColumns(canChange ? setAsked : undefined), [canChange]);
  const requestColumns = useMemo(() => activityColumns(), []);

  const rollBack = usePolicyRequest(appId, (organization, version: number) =>
    RaspService.rollBackPolicy(organization, appId, version)
  );

  return (
    <>
      <HistoryList
        title={akMT('rasp.apps.policyTab.history.versions')}
        rowsLabel={akMT('rasp.apps.policyTab.history.versionsLabel')}
        emptyText={akMT('rasp.apps.policyTab.history.empty')}
        answer={versions}
        columns={columns}
        getRowId={(row) => String(row.version)}
        page={versionsPage}
        onPage={setVersionsPage}
      />

      <HistoryList
        title={akMT('rasp.apps.policyTab.history.activity')}
        rowsLabel={akMT('rasp.apps.policyTab.history.activityLabel')}
        emptyText={akMT('rasp.apps.policyTab.history.noActivity')}
        answer={requests}
        columns={requestColumns}
        getRowId={(row) => row.id}
        page={activityPage}
        onPage={setActivityPage}
      />

      <AkConfirmBox
        isOpen={asked !== undefined}
        title={akMT('rasp.apps.policyTab.history.rollBackTitle', { version: asked ?? 0 })}
        description={akMT('rasp.apps.policyTab.history.rollBackQuestion', { version: asked ?? 0 })}
        confirmText={akMT('rasp.apps.policyTab.history.rollBack')}
        isWorking={rollBack.isPending}
        onConfirm={() =>
          asked !== undefined && rollBack.mutate(asked, { onSettled: () => setAsked(undefined) })
        }
        onCancel={() => setAsked(undefined)}
      />
    </>
  );
}
