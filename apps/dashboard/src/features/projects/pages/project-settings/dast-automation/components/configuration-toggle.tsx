import { useMutation, useQuery } from '@tanstack/react-query';

import { DastAutomationService } from '@irene/api/services/dast-automation';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { automationPreferenceOptions } from '@/features/projects/queries/dast-automation';

interface ConfigurationToggleProps {
  profileId: number | string;
}

/**
 * Whether this project's dynamic scans are started on a schedule.
 *
 * @param props.profileId - The project's active profile, empty until the project is read.
 */
export function ConfigurationToggle({ profileId }: Readonly<ConfigurationToggleProps>) {
  const {
    data: preference,
    isPending,
    refetch: reloadPreference,
  } = useQuery(automationPreferenceOptions(profileId));

  const save = useMutation({
    mutationFn: (enabled: boolean) =>
      DastAutomationService.updateAutomationPreference(profileId, enabled),

    onSuccess: (_, enabled) => {
      akNotify.success(
        enabled ? akMT('scheduledAutomationSuccessOn') : akMT('scheduledAutomationSuccessOff')
      );

      void reloadPreference();
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  return (
    <div className="mb-5.25 flex w-full items-center justify-between">
      <div className="flex w-9/12 flex-col gap-1.75">
        <AkTypography fontWeight="bold">{akMT('enableAutomation')}</AkTypography>

        <AkTypography variant="body2" color="textSecondary" className="max-w-175">
          {akMT('dynScanAutoSchedNote')}
        </AkTypography>
      </div>

      {isPending ? (
        <AkSkeleton
          variant="rectangular"
          width="34px"
          height="17px"
          className="m-1.5 rounded-full"
        />
      ) : (
        <AkToggle
          size="small"
          disabled={save.isPending}
          checked={preference?.dynamic_scan_automation_enabled === true}
          onCheckedChange={(next) => save.mutate(next)}
          aria-label={akMT('enableAutomation')}
          data-test-dast-automation-enable-toggle
        />
      )}
    </div>
  );
}
