import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  PrivacyService,
  type ApiPrivacyProject,
  type ApiPrivacyScanRequest,
} from '@irene/api/services/privacy';

import { ENUMS } from '@irene/enums';
import { privacyKeys } from '@/queries/privacy';

/** Which of the two marks is being cleared. */
type SeenKind = 'pii' | 'geo';

interface MarkPrivacyDataAsSeenInputs {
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
export function useMarkPrivacyDataAsSeen({
  privacyProject,
  request,
  kind,
  isActive,
}: MarkPrivacyDataAsSeenInputs) {
  const queryClient = useQueryClient();
  const { pii_highlight, geo_highlight } = privacyProject ?? {};

  const isUnread = kind === 'pii' ? pii_highlight : geo_highlight;
  const isOtherUnread = kind === 'pii' ? geo_highlight : pii_highlight;

  const { mutate: markDataAsSeen, isIdle: isNotMarkingDataAsSeen } = useMutation({
    mutationFn: async (id: number) => {
      const action = kind === 'pii' ? 'pii_highlight' : 'geo_highlight';
      await PrivacyService.updatePrivacyProject(id, { [action]: false });

      /* The row stops being new only once neither half of it is. */
      if (!isOtherUnread) {
        await PrivacyService.markPrivacyProjectSeen(id);
      }
    },

    onSuccess: () => queryClient.invalidateQueries({ queryKey: privacyKeys.all() }),
  });

  const canClear = isActive && isUnread === true && request?.status === ENUMS.PM_PII_STATUS.SUCCESS;
  const projectId = privacyProject?.id;

  // Mark the data as seen when the tab is opened and the data is unread.
  useEffect(() => {
    if (canClear && projectId !== undefined && isNotMarkingDataAsSeen) {
      markDataAsSeen(projectId);
    }
  }, [canClear, projectId, isNotMarkingDataAsSeen, markDataAsSeen]);
}
