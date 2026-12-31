import { useMutation, useQueryClient } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppPolicyKeys } from '@/features/rasp/queries/app-policy';
import { raspApprovalsKeys } from '@/features/rasp/queries/approvals';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * Asks for a change of an app's policy, says that it now waits for someone
 * else, and reads the tab again, also after a refusal: it may be behind.
 *
 * @param appId - The app.
 * @param ask - Sends the request.
 * @param onAsked - Called once it was accepted.
 * @returns The mutation.
 */
export function usePolicyRequest<Variables>(
  appId: string,
  ask: (organizationId: string, variables: Variables) => Promise<unknown>,
  onAsked?: () => void
) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: Variables) => ask(organizationId, variables),
    onSuccess: () => {
      akNotify.success(akMT('rasp.apps.policyTab.asked'));
      onAsked?.();

      void queryClient.invalidateQueries({ queryKey: raspApprovalsKeys.all(organizationId) });
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: raspAppPolicyKeys.all(organizationId, appId) }),
  });
}
