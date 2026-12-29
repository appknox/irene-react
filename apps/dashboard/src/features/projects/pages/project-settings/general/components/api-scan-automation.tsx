import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ProfileService, type ApiScanAutomationPreference } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  apiScanAutomationOptions,
  projectSettingsKeys,
} from '@/features/projects/queries/project-settings';

interface ApiScanAutomationProps {
  profileId: number | string;
}

/**
 * Whether an API scan is started on its own once a dynamic scan finishes.
 *
 * The switch is held until the current setting has loaded: turning it before
 * then would write a value the reader never saw.
 *
 * @param props.profileId - The project's active profile, which the preference is stored against.
 */
export function ApiScanAutomation({ profileId }: Readonly<ApiScanAutomationProps>) {
  const queryClient = useQueryClient();
  const { data: preference, isPending } = useQuery(apiScanAutomationOptions(profileId));

  const savePreference = useMutation({
    mutationFn: (enabled: boolean) => ProfileService.updateApiScanAutomation(profileId, enabled),
    onSuccess: (saved) => {
      queryClient.setQueryData<ApiScanAutomationPreference>(
        projectSettingsKeys.apiScanAutomation(profileId),
        saved
      );

      akNotify.success(akMT('apiScanAutomation.settingsUpdated'));
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  return (
    <div className="flex w-full items-center justify-between" data-test-api-scan-automation>
      <div className="flex flex-col gap-1">
        <AkTypography tag="h3" variant="h5">
          {akMT('apiScanAutomation.title')}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('apiScanAutomation.description')}
        </AkTypography>
      </div>

      <AkToggle
        checked={preference?.api_scan_automation_enabled ?? false}
        disabled={isPending || savePreference.isPending}
        onCheckedChange={(enabled) => savePreference.mutate(enabled)}
        aria-label={akMT('apiScanAutomation.title')}
        data-test-api-scan-automation-toggle
      />
    </div>
  );
}
