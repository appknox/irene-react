import { useMutation, useQueryClient } from '@tanstack/react-query';

import { RaspService, type ApiRaspAppSettings } from '@irene/api/services/rasp';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppsKeys } from '@/features/rasp/queries/apps';
import { raspKeys } from '@/features/rasp/queries/keys';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * Saves one of an app's settings as soon as it is moved. It reads as moved
 * while it is being saved, and as it was again when that is refused.
 *
 * @param appId - The app.
 * @param name - The setting.
 * @param saved - What is saved now.
 * @param messageOf - What to say once a value is saved.
 * @returns What to show, whether it is being saved, and the way to change it.
 */
export function useAppSetting<Name extends keyof ApiRaspAppSettings>(
  appId: string,
  name: Name,
  saved: ApiRaspAppSettings[Name],
  messageOf: (value: ApiRaspAppSettings[Name]) => string
) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const { mutate, isPending, variables } = useMutation({
    mutationFn: (value: ApiRaspAppSettings[Name]) => {
      const changes: Partial<ApiRaspAppSettings> = {};

      changes[name] = value;

      return RaspService.updateAppSettings(organizationId, appId, changes);
    },
    onSuccess: ({ settings }, value) => {
      queryClient.setQueryData(raspAppsKeys.appSettings(organizationId, appId), settings);
      akNotify.success(messageOf(value));

      /* The list of apps and the page's header say how it is protected. */
      void queryClient.invalidateQueries({ queryKey: raspKeys.apps(organizationId) });
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  return { value: isPending ? variables : saved, isSaving: isPending, save: mutate };
}
