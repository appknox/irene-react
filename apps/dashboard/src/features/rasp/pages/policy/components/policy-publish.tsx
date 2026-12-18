import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';

import { raspRolloutPercent } from '../utils';

/** Props for `RaspPolicyPublish`. */
interface RaspPolicyPublishProps {
  draftCount: number;
  rollout: string;
  canPublish: boolean;
  isPublishing: boolean;
  onRollout: (value: string) => void;
  onPublish: () => void;
  onDiscard: () => void;
}

/**
 * Asks for the draft to be published: at a rollout, through an approval a
 * second operator decides. Nothing goes live on the request alone.
 *
 * @param props.draftCount - How many rules the draft sets; nothing is requested without one.
 * @param props.rollout - The rollout field's text.
 * @param props.canPublish - Whether the member holds `policy:write`.
 * @param props.isPublishing - Whether the preview and request are in flight.
 * @param props.onRollout - Changes the rollout field.
 * @param props.onPublish - Previews the draft and opens its approval.
 * @param props.onDiscard - Clears the draft.
 */
export function RaspPolicyPublish({
  draftCount,
  rollout,
  canPublish,
  isPublishing,
  onRollout,
  onPublish,
  onDiscard,
}: Readonly<RaspPolicyPublishProps>) {
  const percent = raspRolloutPercent(rollout);

  return (
    <RaspPanel title={akMT('rasp.policy.publish.title')} note={akMT('rasp.policy.publish.note')}>
      <RaspPanelBody>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex w-40 flex-col gap-1">
            <AkLabel htmlFor="rasp-policy-rollout" size="small">
              {akMT('rasp.policy.publish.rollout')}
            </AkLabel>

            <AkInput
              id="rasp-policy-rollout"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={5}
              value={rollout}
              hasError={percent === null}
              errorMessage={
                percent === null ? akMT('rasp.policy.publish.rolloutInvalid') : undefined
              }
              onChange={(event) => onRollout(event.target.value)}
            />
          </div>

          <AkButton
            loading={isPublishing}
            disabled={!canPublish || isPublishing || draftCount === 0 || percent === null}
            onClick={onPublish}
            data-test-rasp-policy-request
          >
            {akMT('rasp.policy.publish.request', { count: draftCount })}
          </AkButton>

          <AkButton
            variant="outlined"
            color="neutral"
            disabled={draftCount === 0 || isPublishing}
            onClick={onDiscard}
          >
            {akMT('rasp.policy.publish.discard')}
          </AkButton>
        </div>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.policy.publish.secondApprover')}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.policy.publish.twoSources')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
