import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { prependRecordToPage } from '@irene/api/normalization';
import { ENUMS } from '@irene/enums';
import { useWebsocketRecord, useWebsocketSignal } from '@irene/websocket';
import type { ApiSubmission } from '@irene/api/services/submission';

import { submissionKeys, uploadsInFlightOptions } from '@/features/upload-app/queries/submission';
import { isUploadInQueue } from '@/features/upload-app/utils';
import { useProductFeatureId } from '@/hooks/use-product-feature-id';

/** How long a submission waits before it is shown, so a row leaving and one arriving are not at once. */
const SUBMISSION_APPEARS_AFTER_MS = 300;

/**
 * Adds each submission the server creates to the uploads in flight.
 *
 * The server sends the whole record when it creates one, in whatever status it
 * starts at: a link or store upload starts downloading rather than validating,
 * so reading the validating list again would never find it. Each is held back
 * briefly, so a row leaving and one arriving are not at once.
 *
 * @param queryClient - The cache holding the uploads in flight.
 * @param isOffsec - Whether the offensive-security queue is the one shown.
 */
function useTakeInCreatedUploads(queryClient: QueryClient, isOffsec: boolean) {
  const [created, setCreated] = useState(new Map<ApiSubmission['id'], ApiSubmission>());

  useWebsocketRecord('submission', (submission: ApiSubmission) => {
    if (isUploadInQueue(submission, isOffsec)) {
      setCreated((received) => new Map(received).set(submission.id, submission));
    }
  });

  useEffect(() => {
    if (created.size === 0) {
      return;
    }

    const timer = setTimeout(() => {
      const queryKey = submissionKeys.inFlight(isOffsec);

      created.forEach((submission) =>
        prependRecordToPage(queryClient, queryKey, 'submission', submission)
      );

      setCreated(new Map());
    }, SUBMISSION_APPEARS_AFTER_MS);

    return () => clearTimeout(timer);
  }, [created, queryClient, isOffsec]);
}

/**
 * The account's uploads in flight, kept current, with a call for each one the
 * server finishes with.
 *
 * The list is read again whenever the server counts a new upload, and a
 * submission the server creates is added as it arrives. `onAnalyzing` runs
 * when an upload already seen moves to analysing: one first seen as analysing
 * did not change while this was watching, so it does not count.
 *
 * Both the top bar's upload status and a screen drawn inside the host call it,
 * since the host's own upload popover reports to neither.
 *
 * @param onAnalyzing - Called each time a watched upload reaches analysing.
 * @returns The query holding the uploads.
 */
export function useUploadsInFlight(onAnalyzing: () => void) {
  const queryClient = useQueryClient();
  const isOffsec = useProductFeatureId() === 'offensive-security';
  const uploadsInFlight = useQuery(uploadsInFlightOptions(queryClient, isOffsec));
  const seenStatuses = useRef(new Map<ApiSubmission['id'], ApiSubmission['status']>());
  const { data, refetch } = uploadsInFlight;

  useEffect(() => {
    data?.items.forEach((submission) => {
      const previous = seenStatuses.current.get(submission.id);

      seenStatuses.current.set(submission.id, submission.status);

      if (
        previous !== undefined &&
        previous !== submission.status &&
        submission.status === ENUMS.SUBMISSION_STATUS.ANALYZING
      ) {
        onAnalyzing();
      }
    });
  }, [data, onAnalyzing]);

  /* A counter event has no submission in it, so load the list again. */
  useWebsocketSignal('SubmissionCounter', refetch);

  useTakeInCreatedUploads(queryClient, isOffsec);

  return uploadsInFlight;
}
