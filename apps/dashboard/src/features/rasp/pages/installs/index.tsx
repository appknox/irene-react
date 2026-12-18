import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { RaspService, type ApiRaspInstallRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  RASP_INSTALL_STATES,
  RASP_INSTALLS_PAGE_SIZE,
  raspInstallCountOptions,
  raspInstallRiskOptions,
  raspInstallsKeys,
  raspInstallsPageOptions,
} from '@/features/rasp/queries/installs';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspInstallsHeader } from './components/installs-header';
import { RaspInstallsNotes } from './components/installs-notes';
import { RaspInstallsPager } from './components/installs-pager';
import { RaspInstallRequestNotice } from './components/installs-request-notice';
import { RaspInstallsTable, RaspInstallStateFilter } from './components/installs-table';
import { RaspInstallsTiles } from './components/installs-tiles';

/** A request to revoke or restore one install. */
interface RaspInstallRequest {
  install: ApiRaspInstallRow;
  revoke: boolean;
}

/**
 * The install registry: each install's hardware-bound identity, risk, standing
 * and the policy it last fetched, a page of 200 at a time, narrowed to a state.
 *
 * The page, the risk scores and the counts per state are read on their own
 * every 30 seconds, so a refusal of one leaves the others showing. A member
 * holding `installs:write` may ask to revoke an install or restore a revoked
 * one; either opens an approval a different member decides, and nothing
 * changes on the device until then.
 */
export function RaspInstallsPage() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [state, setState] = useState('');
  const [offset, setOffset] = useState(0);

  const installs = useQuery(raspInstallsPageOptions(organizationId, state, offset));
  const risk = useQuery(raspInstallRiskOptions(organizationId));
  const canRequest = useRaspCan('installs:write');

  const [registered, quarantined, revoked] = useQueries({
    queries: RASP_INSTALL_STATES.map((countedState) =>
      raspInstallCountOptions(organizationId, countedState)
    ),
  });

  const request = useMutation({
    mutationFn: ({ install, revoke }: RaspInstallRequest) =>
      revoke
        ? RaspService.revokeInstall(organizationId, install.id)
        : RaspService.restoreInstall(organizationId, install.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: raspInstallsKeys.approvals(organizationId) }),
  });

  const { mutate, reset } = request;

  const onRequest = useCallback(
    (install: ApiRaspInstallRow, revoke: boolean) => mutate({ install, revoke }),
    [mutate]
  );

  const rows = installs.data?.installs ?? [];
  const total = installs.data?.total ?? offset + rows.length;
  const isEmpty = installs.isSuccess && rows.length === 0 && offset === 0 && !state;

  const chooseState = (nextState: string) => {
    setState(nextState);
    setOffset(0);
    reset();
  };

  return (
    <RaspPage>
      <RaspInstallsHeader
        freshness={raspFreshnessOf(installs, risk, registered, quarantined, revoked)}
      />

      <RaspInstallRequestNotice request={request} />

      <RaspInstallsTiles counts={{ registered, quarantined, revoked }} risk={risk} />

      <RaspPanel
        title={akMT('rasp.installs.list.panelTitle')}
        note={akMT('rasp.installs.list.panelNote')}
      >
        <div className="flex flex-wrap items-end justify-between gap-4 px-4 pt-3">
          <RaspInstallStateFilter state={state} onStateChange={chooseState} />

          <AkTypography variant="body2" color="textSecondary" className="font-mono">
            {akMT('rasp.installs.list.ladder')}
          </AkTypography>
        </div>

        {installs.isPending && <RaspLoadingState />}

        {installs.isError && (
          <RaspErrorState error={installs.error} onRetry={() => void installs.refetch()} />
        )}

        {isEmpty && (
          <RaspEmptyState
            title={akMT('rasp.installs.list.emptyTitle')}
            hint={akMT('rasp.installs.list.emptyHint')}
          />
        )}

        {installs.isSuccess && !isEmpty && (
          <>
            <RaspInstallsTable
              installs={rows}
              risk={risk.data?.installs}
              canRequest={canRequest}
              isRequesting={request.isPending}
              onRequest={onRequest}
            />

            <RaspInstallsPager
              offset={offset}
              shown={rows.length}
              total={total}
              pageSize={RASP_INSTALLS_PAGE_SIZE}
              onOffsetChange={setOffset}
            />
          </>
        )}
      </RaspPanel>

      <RaspInstallsNotes risk={risk.data} />
    </RaspPage>
  );
}
