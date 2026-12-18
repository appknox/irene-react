import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAuditOptions } from '@/features/rasp/queries/settings';

import { RaspAuditApprovalsPanel } from './components/audit-approvals-panel';
import { RaspAuditLogTable } from './components/audit-log-table';

/**
 * The audit log: every enrolment, refusal, publish, rollback and revocation,
 * append-only, newest first. The four-eyes record above it is shown to a
 * member with `policy:write`, the scope the approvals inbox is read with.
 */
export function RaspAuditPage() {
  const organizationId = useRaspOrganizationId();
  const audit = useQuery(raspAuditOptions(organizationId));
  const canSeeApprovals = useRaspCan('policy:write');

  const entries = audit.data?.entries ?? [];

  return (
    <>
      <AkAlert variant="info" role="note" data-test-rasp-audit-append-only>
        <AkAlertDescription>{akMT('rasp.settings.audit.appendOnly')}</AkAlertDescription>
      </AkAlert>

      {canSeeApprovals && <RaspAuditApprovalsPanel />}

      <RaspPanel
        title={akMT('rasp.settings.audit.log.title')}
        note={akMT('rasp.settings.audit.log.note')}
      >
        {audit.isPending && <RaspLoadingState />}

        {audit.isError && (
          <RaspErrorState error={audit.error} onRetry={() => void audit.refetch()} />
        )}

        {audit.isSuccess && entries.length === 0 && (
          <RaspEmptyState title={akMT('rasp.settings.audit.log.emptyTitle')} />
        )}

        {entries.length > 0 && <RaspAuditLogTable entries={entries} />}
      </RaspPanel>
    </>
  );
}
