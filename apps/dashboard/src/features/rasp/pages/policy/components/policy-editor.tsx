import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService, type ApiRaspApprovalRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  raspCurrentPolicyOptions,
  raspMessagesOptions,
  raspThreatCatalogOptions,
} from '@/features/rasp/queries/policy';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspApprovalsKeys, raspApprovalsOptions } from '@/features/rasp/queries/approvals';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import {
  RASP_DEFAULT_DRAFT,
  raspCategoryName,
  raspComposedRisk,
  raspDraftCount,
  raspDraftRules,
  raspReactionCounts,
  type RaspComposedRisk,
  type RaspPolicyDraft,
} from '../utils';

import { useRaspPolicyApp } from '../use-policy-app';
import { RaspPolicyAppSelect } from './policy-app-select';
import { RaspPolicyCategory } from './policy-category';
import { RaspPolicyComposedRisk } from './policy-composed-risk';
import { RaspPolicyPublish } from './policy-publish';
import { RaspPolicyTiles } from './policy-tiles';

/** The category filter's value for every category. */
const ALL_CATEGORIES = 'all';

/** The approval actions that change an app's policy. */
const POLICY_ACTIONS = new Set(['policy.publish', 'policy.rollback']);

/** What the last request answered: the approval it opened, or why it was refused. */
type PublishResult = { kind: 'opened'; approvalId: string } | { kind: 'refused'; text: string };

/**
 * Counts an app's policy requests that wait for a second operator.
 *
 * @param pending - The pending approvals.
 * @param appId - The app.
 * @returns How many publish or rollback requests name the app.
 */
const waitingFor = (pending: ApiRaspApprovalRow[], appId: string) =>
  pending.filter((row) => POLICY_ACTIONS.has(row.action) && row.payload.appId === appId).length;

/** Props for `RaspPolicyEditor`. */
interface RaspPolicyEditorProps {
  app?: string;
  onAppChange: (appId: string) => void;
}

/**
 * The policy editor: what the live policy does for each threat of the
 * catalog, category by category, and a draft of new rules that publishes only
 * through an approval a second operator decides.
 *
 * Requesting previews the draft first, against the version the editor read:
 * a named refusal (a message key the table lacks, a moved state) stops it
 * before any approval opens, and the preview's exception scopes and composed
 * risk are shown. A member without `policy:write` sees the policy and cannot
 * draft. Nothing here suspends protection on a device: a device keeps the last
 * signed policy it holds until it pulls a newer one.
 *
 * @param props.app - The app in the address, if any.
 * @param props.onAppChange - Puts another app in the address.
 */
export function RaspPolicyEditor({ app, onAppChange }: Readonly<RaspPolicyEditorProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const me = useRaspMe();
  const canWrite = useRaspCan('policy:write');
  const { apps, appId } = useRaspPolicyApp(app);

  const threats = useQuery(raspThreatCatalogOptions(organizationId));
  const policy = useQuery(raspCurrentPolicyOptions(organizationId, appId));
  const messages = useQuery(raspMessagesOptions(organizationId, appId));

  const approvals = useQuery({
    ...raspApprovalsOptions(organizationId),
    enabled: Boolean(organizationId) && canWrite,
  });

  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, RaspPolicyDraft>>({});
  const [rollout, setRollout] = useState('100');
  const [result, setResult] = useState<PublishResult | null>(null);
  const [scopeLabels, setScopeLabels] = useState<Record<string, string>>({});
  const [composition, setComposition] = useState<RaspComposedRisk>({ kind: 'none' });

  const catalog = useMemo(() => threats.data ?? [], [threats.data]);
  const categories = useMemo(() => [...new Set(catalog.map((t) => t.category))].sort(), [catalog]);
  const needle = search.trim().toLowerCase();

  const shown = catalog.filter(
    (threat) =>
      (category === ALL_CATEGORIES || threat.category === category) &&
      (!needle || threat.id.includes(needle) || threat.description.toLowerCase().includes(needle))
  );

  const isFiltered = category !== ALL_CATEGORIES || Boolean(needle);
  const shownCategories = categories.filter((id) => shown.some((t) => t.category === id));
  const draftCount = raspDraftCount(drafts);
  const document = policy.data?.document;

  const messageKeys = useMemo(
    () => [...new Set((messages.data ?? []).map((entry) => entry.key))].sort(),
    [messages.data]
  );

  const onDraft = useCallback(
    (threatId: string, patch: Partial<RaspPolicyDraft>) =>
      setDrafts((prev) => ({
        ...prev,
        [threatId]: { ...(prev[threatId] ?? RASP_DEFAULT_DRAFT), ...patch },
      })),
    []
  );

  const publish = useMutation({
    mutationFn: async () => {
      const rolloutPercent = Number(rollout);

      const preview = await RaspService.previewPolicy(
        organizationId,
        appId,
        { appId, defaultAction: 'LOG', rolloutPercent, rules: raspDraftRules(drafts) },
        policy.data?.version ?? 0,
        policy.data?.etag ?? ''
      );

      setScopeLabels(preview.theCommand.exceptionScopes ?? {});
      setComposition(raspComposedRisk(preview.theCommand.document));

      return RaspService.requestPublish(
        organizationId,
        appId,
        preview.theCommand.document,
        rolloutPercent
      );
    },
    onMutate: () => setResult(null),
    onSuccess: ({ approval }) => {
      setResult({ kind: 'opened', approvalId: approval.id });
      void queryClient.invalidateQueries({ queryKey: raspApprovalsKeys.all(organizationId) });
    },
    onError: (refusal) => setResult({ kind: 'refused', text: raspRefusalText(refusal) }),
  });

  const changeApp = (next: string) => {
    setDrafts({});
    setResult(null);
    setScopeLabels({});
    setComposition({ kind: 'none' });
    onAppChange(next);
  };

  if (apps.isSuccess && apps.data.length === 0) {
    return (
      <RaspPanel title={akMT('rasp.policy.catalog.title')}>
        <RaspEmptyState
          title={akMT('rasp.policy.noAppsTitle')}
          hint={akMT('rasp.policy.noAppsHint')}
        />
      </RaspPanel>
    );
  }

  return (
    <>
      {me.data && !canWrite && (
        <AkAlert variant="warning" data-test-rasp-policy-read-only>
          <AkAlertDescription>{akMT('rasp.policy.readOnly')}</AkAlertDescription>
        </AkAlert>
      )}

      {result?.kind === 'opened' && (
        <AkAlert variant="success" role="status" data-test-rasp-policy-opened>
          <AkAlertDescription>
            <span>
              {akMT('rasp.policy.publish.opened', { approval: result.approvalId.slice(0, 8) })}{' '}
              <AkRouterLink to="/dashboard/rasp/approvals">
                {akMT('rasp.policy.tiles.openApprovals')}
              </AkRouterLink>
            </span>
          </AkAlertDescription>
        </AkAlert>
      )}

      {result?.kind === 'refused' && (
        <AkAlert variant="error" data-test-rasp-policy-refused>
          <AkAlertDescription>
            {akMT('rasp.policy.publish.refused', { refusal: result.text })}
          </AkAlertDescription>
        </AkAlert>
      )}

      <RaspPolicyTiles
        policy={policy}
        draftCount={draftCount}
        threatCount={catalog.length}
        monitoring={
          raspReactionCounts(
            document,
            catalog.map((t) => t.id)
          ).LOG
        }
        waiting={approvals.data && waitingFor(approvals.data.pending, appId)}
      />

      <RaspPolicyComposedRisk composition={composition} scopeLabels={scopeLabels} />

      <RaspPanel
        title={akMT('rasp.policy.catalog.title')}
        note={akMT('rasp.policy.catalog.note', { shown: shown.length, total: catalog.length })}
      >
        <div className="flex flex-wrap items-end gap-4 px-4 py-3">
          <RaspPolicyAppSelect
            id="rasp-policy-app"
            apps={apps.data ?? []}
            appId={appId}
            onChange={changeApp}
          />

          <div className="flex w-60 flex-col gap-1">
            <AkLabel id="rasp-policy-category-label" size="small">
              {akMT('rasp.policy.category')}
            </AkLabel>

            <AkSelect value={category} onValueChange={setCategory}>
              <AkSelectTrigger aria-labelledby="rasp-policy-category-label" className="h-9 w-full">
                <AkSelectValue />
              </AkSelectTrigger>

              <AkSelectContent position="popper">
                <AkSelectItem value={ALL_CATEGORIES}>
                  {akMT('rasp.policy.allCategories')}
                </AkSelectItem>

                {categories.map((id) => (
                  <AkSelectItem key={id} value={id}>
                    {raspCategoryName(id)}
                  </AkSelectItem>
                ))}
              </AkSelectContent>
            </AkSelect>
          </div>

          <div className="flex w-60 flex-col gap-1">
            <AkLabel htmlFor="rasp-policy-filter" size="small">
              {akMT('rasp.policy.filterLabel')}
            </AkLabel>

            <AkInput
              id="rasp-policy-filter"
              value={search}
              maxLength={128}
              placeholder={akMT('rasp.policy.filterPlaceholder')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <AkTypography
            variant="body2"
            color="textSecondary"
            className="ml-auto"
            data-test-rasp-policy-draft-count
          >
            {akMT('rasp.policy.rulesSet', { count: draftCount })}
          </AkTypography>
        </div>

        <AkTypography
          variant="body2"
          color="textSecondary"
          className="border-b border-border px-4 pb-3"
        >
          {akMT('rasp.policy.monitoringLegend')}
        </AkTypography>

        {threats.isPending && <RaspLoadingState />}

        {threats.isError && (
          <RaspErrorState error={threats.error} onRetry={() => void threats.refetch()} />
        )}

        {policy.isError && (
          <RaspErrorState error={policy.error} onRetry={() => void policy.refetch()} />
        )}

        {threats.isSuccess && shown.length === 0 && (
          <RaspEmptyState title={akMT('rasp.policy.noMatch')} />
        )}

        {shownCategories.map((id, index) => (
          <RaspPolicyCategory
            key={`${id}:${isFiltered}`}
            category={id}
            threats={shown.filter((threat) => threat.category === id)}
            document={document}
            drafts={drafts}
            defaultExpanded={isFiltered || index === 0}
            canEdit={canWrite}
            messageKeys={messageKeys}
            onDraft={onDraft}
          />
        ))}
      </RaspPanel>

      <RaspPolicyPublish
        draftCount={draftCount}
        rollout={rollout}
        canPublish={canWrite && Boolean(appId)}
        isPublishing={publish.isPending}
        onRollout={setRollout}
        onPublish={() => publish.mutate()}
        onDiscard={() => setDrafts({})}
      />
    </>
  );
}
