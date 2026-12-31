import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppPolicy, ApiRaspPolicyRequestRow } from '@irene/api/services/rasp';

import { RaspErrorState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspApprovalActionName } from '@/features/rasp/pages/approvals/utils';
import { raspAppPolicyOptions } from '@/features/rasp/queries/app-policy';

import { PolicyRollout } from './policy-rollout';

/** Props for `PolicyCard`. */
interface PolicyCardProps {
  appId: string;
  canChange: boolean;
  changeCount: number;
  isPublishing: boolean;
  onPublish: () => void;
  onDiscard: () => void;
}

/** What a request that waits would make live. */
function waitingText({ action, version, rolloutPercent, rollbackFrom }: ApiRaspPolicyRequestRow) {
  if (action === 'policy.publish' && version) {
    return akMT('rasp.apps.policyTab.waiting.publish', { version, percent: rolloutPercent });
  }

  if (rollbackFrom && version) {
    return akMT('rasp.apps.policyTab.waiting.rollback', { from: rollbackFrom, version });
  }

  return akMT('rasp.apps.policyTab.waiting.other', { action: raspApprovalActionName(action) });
}

/** The live version, whether everybody has it, and who published it. */
function LivePolicy({ policy }: Readonly<{ policy: ApiRaspAppPolicy['policy'] }>) {
  if (!policy) {
    return (
      <div className="flex flex-col gap-1">
        <AkTypography tag="h2" variant="h5">
          {akMT('rasp.apps.policyTab.none')}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.apps.policyTab.noneHint')}
        </AkTypography>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <AkTypography tag="h2" variant="h5">
          {akMT('rasp.apps.policyTab.title', { version: policy.version })}
        </AkTypography>

        <RaspStatusChip
          status={policy.status === 'active' ? 'ok' : 'monitoring'}
          label={akMT(`rasp.apps.policyTab.status.${policy.status}`)}
        />
      </div>

      <div className="flex flex-wrap items-baseline gap-1 text-sm text-foreground-muted">
        <span>{akMT('rasp.apps.policyTab.published')}</span>

        <RaspTimestamp iso={policy.publishedAt} withRelative={false} />

        <span>
          {akMT('rasp.apps.policyTab.by', {
            name: policy.publishedBy || akMT('rasp.apps.policyTab.unknownPerson'),
          })}
        </span>
      </div>
    </div>
  );
}

/**
 * The top of an app's Policy tab: the live version, how far it has come, what
 * waits for approval, and the changes that were not asked for yet.
 *
 * Nothing is published during a rollout: the installs it has not reached would
 * have no one version left to run.
 *
 * @param props.appId - The app.
 * @param props.canChange - Whether the member may ask for changes.
 * @param props.changeCount - How many protections the draft changes.
 * @param props.isPublishing - Whether the draft is being sent.
 * @param props.onPublish - Asks for the draft.
 * @param props.onDiscard - Drops the draft.
 */
export function PolicyCard({
  appId,
  canChange,
  changeCount,
  isPublishing,
  onPublish,
  onDiscard,
}: Readonly<PolicyCardProps>) {
  const answer = useQuery(raspAppPolicyOptions(useRaspOrganizationId(), appId));
  const { data } = answer;
  const isRollingOut = data?.policy?.status === 'rolling_out';

  const reach = data?.policy
    ? akMT('rasp.apps.policyTab.draft.starts')
    : akMT('rasp.apps.policyTab.draft.reachesAll');

  return (
    <section
      className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4"
      data-test-rasp-policy-card
    >
      {answer.isPending && (
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">{akMT('rasp.apps.policyTab.loading')}</span>

          <AkSkeleton className="h-7 w-40" />

          <AkSkeleton className="h-5 w-80 max-w-full" />
        </div>
      )}

      {answer.isError && !data && (
        <RaspErrorState error={answer.error} onRetry={() => void answer.refetch()} />
      )}

      {data && <LivePolicy policy={data.policy} />}

      {data?.policy && isRollingOut && (
        <PolicyRollout
          key={data.policy.version}
          appId={appId}
          policy={data.policy}
          canChange={canChange}
        />
      )}

      {data?.waiting.map((request) => (
        <AkAlert key={request.id} variant="info" data-test-rasp-policy-waiting={request.id}>
          <AkAlertDescription>
            <span>
              {waitingText(request)}{' '}
              {request.requestedBy &&
                akMT('rasp.apps.policyTab.waiting.askedBy', { name: request.requestedBy })}
            </span>

            <AkRouterLink to="/dashboard/rasp/approvals">
              {akMT('rasp.apps.policyTab.waiting.open')}
            </AkRouterLink>
          </AkAlertDescription>
        </AkAlert>
      ))}

      {data && changeCount > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
          data-test-rasp-policy-draft
        >
          <AkTypography variant="body2" role="status">
            <strong>{akMT('rasp.apps.policyTab.draft.count', { count: changeCount })}</strong>{' '}
            {isRollingOut ? akMT('rasp.apps.policyTab.draft.blocked') : reach}
          </AkTypography>

          <div className="flex items-center gap-2">
            <AkButton
              variant="outlined"
              color="neutral"
              disabled={isPublishing}
              onClick={onDiscard}
            >
              {akMT('rasp.apps.policyTab.draft.discard')}
            </AkButton>

            <AkButton loading={isPublishing} disabled={isRollingOut} onClick={onPublish}>
              {akMT('rasp.apps.policyTab.draft.publish')}
            </AkButton>
          </div>
        </div>
      )}
    </section>
  );
}
