import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspApprovalsKeys, raspApprovalsOptions } from '@/features/rasp/queries/approvals';
import { raspKeys } from '@/features/rasp/queries/keys';
import { raspPolicyKeys } from '@/features/rasp/queries/policy';
import { raspSettingsKeys } from '@/features/rasp/queries/settings';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { RaspApprovalRequest } from './components/approval-request';
import { RaspApprovalsDecided } from './components/approvals-decided';
import { RaspApprovalsFilters } from './components/approvals-filters';
import { RASP_APPROVALS_NO_FILTER, raspFilterApprovals } from './utils';

/**
 * The approvals inbox, the second pair of eyes: strong actions (a publish, a
 * rollback, a kill switch, a revocation) wait here until an operator other
 * than the one who asked decides them, and every decision is kept below.
 *
 * The inbox is read again every 15 seconds. The member's own requests cannot
 * be approved from here, and rasp-api refuses it besides. Deciding never
 * suspends protection on a device. Reading and deciding need `policy:write`.
 */
export function RaspApprovalsPage() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const me = useRaspMe();
  const canDecide = useRaspCan('policy:write');
  const approvals = useQuery(raspApprovalsOptions(organizationId));
  const [filter, setFilter] = useState(RASP_APPROVALS_NO_FILTER);

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      RaspService.decideApproval(organizationId, id, approve),
    onSuccess: ({ executed }) => {
      void queryClient.invalidateQueries({ queryKey: raspApprovalsKeys.all(organizationId) });
      void queryClient.invalidateQueries({ queryKey: raspSettingsKeys.audit(organizationId) });

      /* An app's Policy tab shows what waits, so a refusal changes it too. */
      void queryClient.invalidateQueries({ queryKey: raspKeys.apps(organizationId) });

      if (executed?.policy) {
        void queryClient.invalidateQueries({
          queryKey: raspPolicyKeys.currentPolicy(organizationId, executed.policy.appId),
        });
      }
    },
  });

  const subject = me.data?.subject;
  const pending = approvals.data?.pending ?? [];
  const decided = approvals.data?.decided ?? [];
  const own = pending.filter((row) => row.requestedBy === subject).length;
  const approved = decided.filter((row) => row.state === 'approved').length;
  const shown = raspFilterApprovals(pending, filter);

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.approvals.title')}
        subtitle={akMT('rasp.approvals.subtitle')}
      />

      <AkAlert variant="info" role="note" data-test-rasp-approvals-law>
        <AkAlertDescription>{akMT('rasp.approvals.law')}</AkAlertDescription>
      </AkAlert>

      {me.data && !canDecide && (
        <AkAlert variant="warning" data-test-rasp-approvals-not-allowed>
          <AkAlertDescription>{akMT('rasp.approvals.notAllowed')}</AkAlertDescription>
        </AkAlert>
      )}

      {decide.isError && (
        <AkAlert variant="error" data-test-rasp-approvals-decide-refused>
          <AkAlertDescription>{raspRefusalText(decide.error)}</AkAlertDescription>
        </AkAlert>
      )}

      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.approvals.tiles.pending')}
          isLoading={approvals.isPending}
          value={formatRaspCount(pending.length)}
          footnote={akMT('rasp.approvals.tiles.pendingHint')}
        />

        <RaspStatTile
          label={akMT('rasp.approvals.tiles.canDecide')}
          isLoading={approvals.isPending || me.isPending}
          value={formatRaspCount(pending.length - own)}
          footnote={akMT('rasp.approvals.tiles.canDecideHint')}
        />

        <RaspStatTile
          label={akMT('rasp.approvals.tiles.own')}
          isLoading={approvals.isPending || me.isPending}
          value={formatRaspCount(own)}
          footnote={akMT('rasp.approvals.tiles.ownHint')}
        />

        <RaspStatTile
          label={akMT('rasp.approvals.tiles.decided')}
          isLoading={approvals.isPending}
          value={formatRaspCount(decided.length)}
          footnote={akMT('rasp.approvals.tiles.decidedHint', {
            approved,
            refused: decided.length - approved,
          })}
        />
      </RaspStatTiles>

      <RaspPanel
        title={akMT('rasp.approvals.pending.title')}
        note={akMT('rasp.approvals.pending.note', { count: pending.length })}
      >
        {approvals.isPending && <RaspLoadingState />}

        {approvals.isError && (
          <RaspErrorState error={approvals.error} onRetry={() => void approvals.refetch()} />
        )}

        {approvals.isSuccess && pending.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.approvals.pending.emptyTitle')}
            hint={akMT('rasp.approvals.pending.emptyHint')}
          />
        )}

        {pending.length > 0 && (
          <>
            <RaspApprovalsFilters
              pending={pending}
              subject={subject}
              filter={filter}
              onChange={setFilter}
            />

            {shown.length === 0 && (
              <RaspEmptyState title={akMT('rasp.approvals.pending.noMatch')} />
            )}

            <ul aria-label={akMT('rasp.approvals.pending.title')}>
              {shown.map((approval) => (
                <RaspApprovalRequest
                  key={approval.id}
                  approval={approval}
                  isOwn={approval.requestedBy === subject}
                  canDecide={canDecide}
                  isDeciding={decide.isPending}
                  onDecide={(approve) => decide.mutate({ id: approval.id, approve })}
                />
              ))}
            </ul>
          </>
        )}
      </RaspPanel>

      <RaspPanel
        title={akMT('rasp.approvals.decided.title')}
        note={akMT('rasp.approvals.decided.note')}
      >
        {approvals.isSuccess && <RaspApprovalsDecided decided={decided} />}
      </RaspPanel>
    </RaspPage>
  );
}
