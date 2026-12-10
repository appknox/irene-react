import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ENUMS } from '@irene/enums';
import { PrivacyService } from '@irene/api/services/privacy';
import type { ApiPrivacyProject, ApiPrivacyScanRequest } from '@irene/api/services/privacy';

import { privacyKeys } from '@/queries/privacy';

/** Which of the two marks is being cleared. */
type SeenKind = 'pii' | 'geo';

interface MarkSeenInputs {
  privacyProject?: ApiPrivacyProject;
  request?: ApiPrivacyScanRequest;
  kind: SeenKind;
  isActive: boolean;
}

/**
 * Clears the mark on a tab once the reader has it open.
 *
 * Only a scan that finished in full clears it: a partial one has more to say,
 * and the reader has not seen what is still coming. Once both marks are clear
 * the row in the list is marked seen too, so the list agrees with the screen.
 *
 * @param inputs - The app, the scan behind the tab, which mark, and whether that tab is open.
 */
export function useMarkSeen({ privacyProject, request, kind, isActive }: MarkSeenInputs) {
  const queryClient = useQueryClient();

  const isUnread = kind === 'pii' ? privacyProject?.pii_highlight : privacyProject?.geo_highlight;

  const isOtherUnread =
    kind === 'pii' ? privacyProject?.geo_highlight : privacyProject?.pii_highlight;

  const markSeen = useMutation({
    mutationFn: async (id: number) => {
      await PrivacyService.updatePrivacyProject(id, {
        [kind === 'pii' ? 'pii_highlight' : 'geo_highlight']: false,
      });

      /* The row stops being new only once neither half of it is. */
      if (!isOtherUnread) {
        await PrivacyService.markPrivacyProjectSeen(id);
      }
    },

    onSuccess: () => queryClient.invalidateQueries({ queryKey: privacyKeys.all() }),
  });

  const canClear =
    isActive && isUnread === true && request?.status === ENUMS.PM_PII_STATUS.SUCCESS;

  const projectId = privacyProject?.id;
  const { mutate, isIdle } = markSeen;

  useEffect(() => {
    if (canClear && projectId !== undefined && isIdle) {
      mutate(projectId);
    }
  }, [canClear, projectId, isIdle, mutate]);
}
