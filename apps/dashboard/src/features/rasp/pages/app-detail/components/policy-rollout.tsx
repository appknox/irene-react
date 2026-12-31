import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService, type ApiRaspAppPolicy } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkProgressLinear } from '@irene/ui/ak-progress-linear';
import { AkTypography } from '@irene/ui/ak-typography';

import { usePolicyRequest } from '../use-policy-request';

/** The shares a policy grows by, in percent. */
const SHARES = [25, 50, 75, 100];

/** Props for `PolicyRollout`. */
interface PolicyRolloutProps {
  appId: string;
  policy: NonNullable<ApiRaspAppPolicy['policy']>;
  canChange: boolean;
}

/**
 * How many installs have the live policy, what the others run, and the way to
 * reach more of them. A share only grows; the way back is a rollback.
 *
 * @param props.appId - The app.
 * @param props.policy - Its live policy.
 * @param props.canChange - Whether the member may ask for more.
 */
export function PolicyRollout({ appId, policy, canChange }: Readonly<PolicyRolloutProps>) {
  const { version, rolloutPercent, previousVersion } = policy;
  const higher = SHARES.filter((share) => share > rolloutPercent);
  const [share, setShare] = useState(() => higher[0] ?? 100);

  const rollOut = usePolicyRequest(appId, (organizationId, percent: number) =>
    RaspService.rollOutPolicy(organizationId, appId, version, percent)
  );

  return (
    <div className="flex flex-wrap items-end justify-between gap-4" data-test-rasp-policy-rollout>
      <div className="flex min-w-60 flex-1 flex-col gap-1.5">
        <AkTypography variant="body2">
          <strong>{akMT('rasp.apps.policyTab.rollout.share', { percent: rolloutPercent })}</strong>{' '}
          {previousVersion
            ? akMT('rasp.apps.policyTab.rollout.rest', { version: previousVersion })
            : akMT('rasp.apps.policyTab.rollout.restNone')}
        </AkTypography>

        <AkProgressLinear
          value={rolloutPercent}
          label={akMT('rasp.apps.policyTab.rollout.label')}
        />
      </div>

      {canChange && (
        <div className="flex items-center gap-2">
          <AkSelect value={String(share)} onValueChange={(next) => setShare(Number(next))}>
            <AkSelectTrigger
              aria-label={akMT('rasp.apps.policyTab.rollout.to')}
              className="h-9 w-44"
            >
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              {higher.map((percent) => (
                <AkSelectItem key={percent} value={String(percent)}>
                  {akMT('rasp.apps.policyTab.rollout.option', { percent })}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>

          <AkButton
            variant="outlined"
            loading={rollOut.isPending}
            onClick={() => rollOut.mutate(share)}
          >
            {akMT('rasp.apps.policyTab.rollout.ask')}
          </AkButton>
        </div>
      )}
    </div>
  );
}
