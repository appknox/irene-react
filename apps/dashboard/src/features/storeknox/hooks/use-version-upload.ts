import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  StoreknoxService,
  type ApiSkAppVersion,
  type ApiSkInventoryApp,
} from '@irene/api/services/storeknox';

import { patchPaginationItem } from '@irene/api/normalization';
import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { ApiPage } from '@irene/api/utils/pagination';

import { useTrackedSubmission } from '@/features/storeknox/hooks/use-tracked-submission';
import { storeknoxKeys } from '@/features/storeknox/queries/inventory';
import { skErrorMessage } from '@/features/storeknox/utils/error-message';
import { useSkAppVersion } from '@/relations/storeknox/app-version';
import { isReadOnly } from '@/relations/storeknox/sk-app';
import { submissionIsAnalyzing, useSubmission } from '@/relations/submission';

/** One store version's upload and its file, as irene's version actions cell keeps them. */
export function useVersionUpload(version: ApiSkAppVersion, app: ApiSkInventoryApp) {
  const queryClient = useQueryClient();
  const [showAppUploadState, setShowAppUploadState] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { isPending: fileIsPending } = useSkAppVersion(version);

  const tracked = useTrackedSubmission(version.upload_submission, (moved) => {
    setModalOpen(false);

    if (submissionIsAnalyzing(moved)) {
      void queryClient.invalidateQueries({ queryKey: storeknoxKeys.appVersionsOf(app.id) });
      void queryClient.invalidateQueries({ queryKey: storeknoxKeys.inventoryApp(app.id) });
    }
  });

  const readOnly = isReadOnly(app);

  const initiateUpload = useMutation({
    mutationFn: async () => {
      const reloaded = await StoreknoxService.getAppVersion(version.id);

      /* Patches every cached page holding the version, as irene's `skAppVersion.reload()`. */
      queryClient.setQueriesData<ApiPage<ApiSkAppVersion>>(
        { queryKey: storeknoxKeys.appVersionsOf(app.id) },
        (page) => patchPaginationItem(page, version.id, reloaded)
      );

      if (!reloaded.can_initiate_upload) {
        /* Another member started a re-upload while this page was open. */
        tracked.refetch();
        setModalOpen(false);
        akNotify.error(akMT('storeknox.initiateUploadMessages.cannotIntiateUploadForVersion'));

        return;
      }

      const started = await StoreknoxService.initiateAppVersionUpload(version.id);

      tracked.follow(started.id);
      setShowAppUploadState(true);
      setModalOpen(false);
    },

    onError: unlessRateLimited((error) => akNotify.error(skErrorMessage(error))),
  });

  const { submission, userCanAccessSubmission } = tracked;
  const { isFailed: failed, isAnalyzing } = useSubmission(submission);
  const canInitiateUpload = version.can_initiate_upload;
  const uploadIsInProgressForNonInitiator = !userCanAccessSubmission && !canInitiateUpload;

  return {
    submission,
    userCanAccessSubmission,
    canInitiateUpload,
    submissionErrorMessage: version.submission_error_message,
    readOnly,
    modalOpen,
    setModalOpen,
    isLoading: tracked.isLoading || fileIsPending,
    isInitiating: initiateUpload.isPending,
    submissionFailed: failed,
    uploadIncomplete: (userCanAccessSubmission && failed) || uploadIsInProgressForNonInitiator,
    fileIsBeingAnalyzed: userCanAccessSubmission && isAnalyzing,
    appIsAnalyzing: isAnalyzing,
    showNoActionText: !showAppUploadState && version.file !== null,

    showUploadedAppCurrentStatus:
      uploadIsInProgressForNonInitiator ||
      (userCanAccessSubmission && Boolean(submission)) ||
      showAppUploadState,

    initiateUpload: () => {
      if (!readOnly) {
        initiateUpload.mutate();
      }
    },
  };
}
