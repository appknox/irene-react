import { queryOptions } from '@tanstack/react-query';
import { SubmissionService } from '@irene/api/services/submission';

/** The cache keys for the uploads a file can have come from. */
export const submissionKeys = {
  all: () => ['submission'] as const,
  detail: (id: number | string) => [...submissionKeys.all(), 'detail', id] as const,
};

/**
 * Builds the query for where a file came from.
 *
 * Asked for only once the file names a submission: a binary that was uploaded
 * rather than pulled from a store names none.
 *
 * @param id - The submission id, absent for an uploaded file.
 * @returns Query options resolving to the submission.
 */
export const submissionOptions = (id: number | null | undefined) =>
  queryOptions({
    queryKey: submissionKeys.detail(id ?? 'none'),
    queryFn: () => SubmissionService.getSubmission(id ?? ''),
    enabled: Boolean(id),
    staleTime: Infinity,
  });
