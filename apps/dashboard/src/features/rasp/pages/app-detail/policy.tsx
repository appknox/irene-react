import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspPolicyResponsesOptions } from '@/features/rasp/queries/app-policy';

import { PolicyCard } from './components/policy-card';
import { PolicyHistory } from './components/policy-history';
import { ResponseList } from './components/response-list';
import { raspDraftChanges, raspWithDraft, type RaspPolicyDraft } from './policy-draft';
import { usePolicyRequest } from './use-policy-request';

/**
 * An app's Policy tab: what is live, what each protection does, and how that
 * came to be. What the member changes stays a draft, whichever view is open,
 * until they ask for it; it is live once someone else approves it.
 *
 * @param props.appId - The app.
 */
export function RaspAppPolicy({ appId }: Readonly<{ appId: string }>) {
  const navigate = useNavigate({ from: '/dashboard/rasp/apps/$appId/policy' });
  const { view } = useSearch({ from: '/_authenticated/dashboard_/rasp/apps/$appId/policy' });
  const canChange = useRaspCan('policy:write');
  const [draft, setDraft] = useState<RaspPolicyDraft>({});
  const responses = useQuery(raspPolicyResponsesOptions(useRaspOrganizationId(), appId));
  const live = responses.data?.items ?? [];
  const changes = raspDraftChanges(live, draft);

  const publish = usePolicyRequest(
    appId,
    (organizationId, fromVersion: number) =>
      RaspService.publishPolicyResponses(organizationId, appId, fromVersion, changes),
    () => setDraft({})
  );

  return (
    <>
      <PolicyCard
        appId={appId}
        canChange={canChange}
        changeCount={Object.keys(changes).length}
        isPublishing={publish.isPending}
        onPublish={() => responses.data && publish.mutate(responses.data.version)}
        onDiscard={() => {
          setDraft({});
          akNotify.success(akMT('rasp.apps.policyTab.draft.discarded'));
        }}
      />

      <AkTabs
        value={view ?? 'responses'}
        onValueChange={(next) =>
          void navigate({ search: next === 'history' ? { view: next } : {}, replace: true })
        }
      >
        <AkTabsList variant="segmented" aria-label={akMT('rasp.apps.policyTab.view')}>
          <AkTabsTrigger value="responses">
            {akMT('rasp.apps.policyTab.views.responses')}
          </AkTabsTrigger>

          <AkTabsTrigger value="history">{akMT('rasp.apps.policyTab.views.history')}</AkTabsTrigger>
        </AkTabsList>
      </AkTabs>

      {view === 'history' ? (
        <PolicyHistory appId={appId} canChange={canChange} />
      ) : (
        <ResponseList
          rows={raspWithDraft(live, changes)}
          isPending={responses.isPending}
          error={responses.data ? null : responses.error}
          canChange={canChange}
          onRetry={() => void responses.refetch()}
          onDraft={(next) => setDraft((held) => ({ ...held, ...next }))}
        />
      )}

      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.apps.policyTab.more')}{' '}
        <AkRouterLink to="/dashboard/rasp/policy" search={{ app: appId }}>
          {akMT('rasp.apps.policyTab.moreLink')}
        </AkRouterLink>
      </AkTypography>
    </>
  );
}
