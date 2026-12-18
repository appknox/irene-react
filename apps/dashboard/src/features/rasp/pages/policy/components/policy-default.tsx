import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService, type ApiRaspProfileRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspProfilesOptions } from '@/features/rasp/queries/common';
import { raspKeys } from '@/features/rasp/queries/keys';
import { raspDefaultPolicyOptions, raspPolicyKeys } from '@/features/rasp/queries/policy';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { isRaspMonitorBaseline } from '../utils';

/** The longest profile name rasp-api stores. */
const MAX_NAME_LENGTH = 128;

/** What the last change answered, for the status line. */
type DefaultResult = { kind: 'chosen' | 'created' } | { kind: 'refused'; text: string };

/**
 * The policy apps enrolled from now on start with: a signed monitor baseline,
 * chosen from the existing ones or created here. It affects future enrolments
 * only; blocking actions still need their approval by a second operator.
 * Choosing or creating needs `policy:write`.
 */
export function RaspPolicyDefault() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const canWrite = useRaspCan('policy:write');

  const selected = useQuery(raspDefaultPolicyOptions(organizationId));
  const profiles = useQuery(raspProfilesOptions(organizationId));

  const [profileId, setProfileId] = useState('');
  const [name, setName] = useState('');
  const [result, setResult] = useState<DefaultResult | null>(null);

  const baselines = (profiles.data ?? []).filter(isRaspMonitorBaseline);
  const refused = (error: unknown) => setResult({ kind: 'refused', text: raspRefusalText(error) });

  const choose = useMutation({
    mutationFn: (profile: ApiRaspProfileRow) =>
      RaspService.setDefaultPolicy(organizationId, profile.id, profile.revision),
    onMutate: () => setResult(null),
    onSuccess: () => {
      setResult({ kind: 'chosen' });

      void queryClient.invalidateQueries({
        queryKey: raspPolicyKeys.defaultPolicy(organizationId),
      });
    },
    onError: refused,
  });

  const create = useMutation({
    mutationFn: async () => {
      const { profile } = await RaspService.createProfile(organizationId, {
        name: name.trim(),
        description: akMT('rasp.policy.default.createdDescription'),
        protections: [],
        defaultResponses: {},
        isBaseline: true,
      });

      return RaspService.setDefaultPolicy(organizationId, profile.id, profile.revision);
    },
    onMutate: () => setResult(null),
    onSuccess: () => {
      setResult({ kind: 'created' });
      setName('');
      void queryClient.invalidateQueries({ queryKey: raspKeys.profiles(organizationId) });

      void queryClient.invalidateQueries({
        queryKey: raspPolicyKeys.defaultPolicy(organizationId),
      });
    },
    onError: refused,
  });

  const submitChoice = (event: FormEvent) => {
    event.preventDefault();
    const profile = baselines.find((row) => row.id === profileId);

    if (profile) {
      choose.mutate(profile);
    }
  };

  const submitCreate = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  const current = selected.data;

  return (
    <RaspPanel title={akMT('rasp.policy.default.title')} note={akMT('rasp.policy.default.note')}>
      {selected.isPending && <RaspLoadingState rows={1} />}

      {selected.isError && (
        <RaspErrorState error={selected.error} onRetry={() => void selected.refetch()} />
      )}

      <RaspPanelBody>
        {selected.isSuccess && (
          <div className="flex flex-wrap items-center gap-3" data-test-rasp-default-current>
            {current ? (
              <>
                <AkTypography tag="span" variant="subtitle2">
                  {current.profileName}
                </AkTypography>

                <AkTypography tag="span" variant="body2" color="textSecondary">
                  {akMT('rasp.policy.default.revision', { revision: current.revision })}
                </AkTypography>

                <RaspStatusChip status="monitoring" label={current.mode} />
              </>
            ) : (
              <AkTypography variant="body2" color="textSecondary">
                {akMT('rasp.policy.default.none')}
              </AkTypography>
            )}
          </div>
        )}

        {result && (
          <AkAlert
            variant={result.kind === 'refused' ? 'error' : 'success'}
            role="status"
            data-test-rasp-default-result
          >
            <AkAlertDescription>
              {result.kind === 'refused'
                ? akMT('rasp.policy.default.refused', { refusal: result.text })
                : akMT(`rasp.policy.default.${result.kind}`)}
            </AkAlertDescription>
          </AkAlert>
        )}

        {canWrite && (
          <>
            {profiles.isError && (
              <RaspErrorState error={profiles.error} onRetry={() => void profiles.refetch()} />
            )}

            <form className="flex flex-col gap-1" onSubmit={submitChoice}>
              <AkLabel id="rasp-default-profile-label" size="small">
                {akMT('rasp.policy.default.choose')}
              </AkLabel>

              <div className="flex flex-wrap items-center gap-3">
                <AkSelect value={profileId} onValueChange={setProfileId}>
                  <AkSelectTrigger
                    aria-labelledby="rasp-default-profile-label"
                    className="h-9 w-80"
                  >
                    <AkSelectValue placeholder={akMT('rasp.policy.default.selectProfile')} />
                  </AkSelectTrigger>

                  <AkSelectContent position="popper">
                    {baselines.map((profile) => (
                      <AkSelectItem key={profile.id} value={profile.id}>
                        {akMT('rasp.policy.default.profileOption', {
                          name: profile.name,
                          revision: profile.revision,
                        })}
                      </AkSelectItem>
                    ))}
                  </AkSelectContent>
                </AkSelect>

                <AkButton
                  type="submit"
                  loading={choose.isPending}
                  disabled={!profileId || choose.isPending}
                >
                  {akMT('rasp.policy.default.use')}
                </AkButton>
              </div>
            </form>

            <form className="flex flex-col gap-1" onSubmit={submitCreate}>
              <AkLabel htmlFor="rasp-default-name" size="small">
                {akMT('rasp.policy.default.create')}
              </AkLabel>

              <div className="flex flex-wrap items-center gap-3">
                <AkInput
                  id="rasp-default-name"
                  wrapperClassName="w-80"
                  required
                  maxLength={MAX_NAME_LENGTH}
                  value={name}
                  placeholder={akMT('rasp.policy.default.namePlaceholder')}
                  onChange={(event) => setName(event.target.value)}
                />

                <AkButton
                  type="submit"
                  variant="outlined"
                  color="neutral"
                  loading={create.isPending}
                  disabled={!name.trim() || create.isPending}
                >
                  {akMT('rasp.policy.default.createAndSelect')}
                </AkButton>
              </div>
            </form>
          </>
        )}

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.policy.default.footnote')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
