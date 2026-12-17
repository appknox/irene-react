import type { ApiSubmission, ApiSubmissionStatus } from '@irene/api/services/submission';
import { ENUMS } from '@irene/enums';

/* A stage the server does not report progress for has no percentage, which reads as "not uploading". */
const PROGRESS_BY_STATUS: Partial<Record<ApiSubmissionStatus, number>> = {
  [ENUMS.SUBMISSION_STATUS.STORE_VALIDATING_URL]: 20,
  [ENUMS.SUBMISSION_STATUS.STORE_DOWNLOAD_PREPARE]: 30,
  [ENUMS.SUBMISSION_STATUS.STORE_DOWNLOADING]: 40,
  [ENUMS.SUBMISSION_STATUS.STORE_UPLOAD_PREPARE]: 50,
  [ENUMS.SUBMISSION_STATUS.STORE_UPLOADING]: 60,
  [ENUMS.SUBMISSION_STATUS.VALIDATE_PREPARE]: 70,
  [ENUMS.SUBMISSION_STATUS.VALIDATING]: 80,
};

const FAILED_STATUSES: ReadonlySet<ApiSubmissionStatus> = new Set([
  ENUMS.SUBMISSION_STATUS.DOWNLOAD_FAILED,
  ENUMS.SUBMISSION_STATUS.VALIDATE_FAILED,
  ENUMS.SUBMISSION_STATUS.STORE_URL_VALIDATION_FAILED,
  ENUMS.SUBMISSION_STATUS.STORE_DOWNLOAD_FAILED,
  ENUMS.SUBMISSION_STATUS.STORE_UPLOAD_FAILED,
]);

/**
 * A store upload's progress percentage; undefined rather than zero for an unlisted stage, since
 * that means no upload is running.
 */
export const submissionProgress = (submission: ApiSubmission | null | undefined) =>
  submission ? PROGRESS_BY_STATUS[submission.status] : undefined;

/** Whether a store upload stopped at a failed stage. */
export const submissionFailed = (submission: ApiSubmission | null | undefined) =>
  Boolean(submission && FAILED_STATUSES.has(submission.status));

/** Whether the upload reached Appknox and the file is being analysed. */
export const submissionIsAnalyzing = (submission: ApiSubmission | null | undefined) =>
  submission?.status === ENUMS.SUBMISSION_STATUS.ANALYZING;

/** Every question the screens ask of an upload, answered for an upload that is not there. */
export function submissionStates(submission: ApiSubmission | null | undefined) {
  return {
    progress: submissionProgress(submission),
    isFailed: submissionFailed(submission),
    isAnalyzing: submissionIsAnalyzing(submission),
  };
}

/**
 * An upload as a screen reads it: the record and how far it has got.
 *
 * The file the upload becomes is not fetched here. A screen that needs it holds
 * the app or the version that points at it, and reads it from there, which is
 * the record that stays correct once the upload is over.
 *
 * @param submission - The upload on screen, null or absent when none is running.
 */
export function useSubmission(submission: ApiSubmission | null | undefined) {
  return { submission, ...submissionStates(submission) };
}
