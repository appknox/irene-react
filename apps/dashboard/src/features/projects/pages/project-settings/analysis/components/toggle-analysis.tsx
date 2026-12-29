import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ProfileService } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { projectKeys } from '@/features/projects/queries/projects';

interface ToggleAnalysisProps {
  projectId: string;
  profileId: number | string;
  showsUnknownAnalysis: boolean;
  disabled: boolean;
}

/**
 * Whether findings the scan never tested are counted in the project's results.
 *
 * The setting is stored against the profile but read off the project, which is
 * why the project is re-read once it is saved.
 *
 * @param props.projectId - The project the setting is read from.
 * @param props.profileId - The project's active profile, which the setting is stored against.
 * @param props.showsUnknownAnalysis - Whether untested findings are counted today.
 * @param props.disabled - Whether the switch is held, which it is until the project has loaded.
 */
export function ToggleAnalysis({
  projectId,
  profileId,
  showsUnknownAnalysis,
  disabled,
}: Readonly<ToggleAnalysisProps>) {
  const queryClient = useQueryClient();

  const saveUnknownAnalysis = useMutation({
    mutationFn: (status: boolean) => ProfileService.updateUnknownAnalysisStatus(profileId, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      akNotify.success(akMT('savedPreferences'));
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  return (
    <div className="flex flex-col" data-test-toggle-analysis>
      <AkTypography tag="h3" variant="h5" gutterBottom>
        {akMT('showUntestedAnalysis')}
      </AkTypography>

      <label className="flex w-fit items-center">
        <AkToggle
          size="small"
          className="ml-0"
          checked={showsUnknownAnalysis}
          disabled={disabled || saveUnknownAnalysis.isPending}
          onCheckedChange={(checked) => saveUnknownAnalysis.mutate(checked)}
          data-test-toggle-analysis-switch
        />

        <AkTypography tag="span">{akMT('otherTemplates.showUntestedAnalysis')}</AkTypography>
      </label>
    </div>
  );
}
