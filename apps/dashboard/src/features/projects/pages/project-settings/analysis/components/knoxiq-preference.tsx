import { useMutation, useQuery } from '@tanstack/react-query';

import { ProfileService } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { profileOptions } from '@/features/projects/queries/project-settings';

const AUTOMATED_TRIGGER = 'automated';
const MANUAL_TRIGGER = 'manual';

interface KnoxIqPreferenceProps {
  profileId: number | string;
}

/**
 * Whether KnoxIQ reviews a finding on its own or waits to be asked.
 *
 * @param props.profileId - The project's active profile, which the preference is stored against.
 */
export function KnoxIqPreference({ profileId }: Readonly<KnoxIqPreferenceProps>) {
  const { data: profile, isPending, refetch: reloadProfile } = useQuery(profileOptions(profileId));

  const saveTriggerPreference = useMutation({
    mutationFn: (status: boolean) => ProfileService.updateKnoxiqAutomatedTrigger(profileId, status),
    onSuccess: () => {
      akNotify.success(akMT('savedPreferences'));
      void reloadProfile();
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const selectedTriggerOption =
    profile?.knoxiq_automated_trigger === true ? AUTOMATED_TRIGGER : MANUAL_TRIGGER;

  return (
    <div className="flex flex-col" data-test-knoxiq-preference>
      <AkTypography tag="h3" variant="h5" gutterBottom>
        {akMT('knoxIq.title')}
      </AkTypography>

      <AkTypography className="mt-1.75" variant="body2" color="textSecondary">
        {akMT('knoxIq.knoxIQPreferenceDesc')}
      </AkTypography>

      <AkRadioGroup
        className="mt-1.75 flex w-fit flex-col items-start gap-2.5"
        value={selectedTriggerOption}
        disabled={isPending || saveTriggerPreference.isPending}
        onValueChange={(value) => saveTriggerPreference.mutate(value === AUTOMATED_TRIGGER)}
        aria-label={akMT('knoxIq.title')}
      >
        <label className="flex w-fit items-center gap-1.5">
          <AkRadio value={AUTOMATED_TRIGGER} data-test-knoxiq-preference-automated />

          <AkTypography tag="span">{akMT('automated')}</AkTypography>
        </label>

        <label className="flex w-fit items-center gap-1.5">
          <AkRadio value={MANUAL_TRIGGER} data-test-knoxiq-preference-manual />

          <AkTypography tag="span">{akMT('manual')}</AkTypography>
        </label>
      </AkRadioGroup>
    </div>
  );
}
