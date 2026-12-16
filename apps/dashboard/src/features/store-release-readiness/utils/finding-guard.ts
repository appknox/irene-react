import { redirect } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { findingOptions } from '@/features/store-release-readiness/queries/store-release-readiness';

/**
 * Reads a finding before its page draws, and sends the reader back to its scan
 * when the finding no longer exists. Any other failure is thrown on to the
 * route's error screen.
 *
 * Shared by this app's own route and the embedded screen, so both guard the
 * page the same way. The scan's page is a page of either router, so the redirect
 * stays in it rather than going through `redirectToPage`.
 *
 * @param queryClient - The cache the page reads the finding from.
 * @param scanId - The scan the finding belongs to.
 * @param findingId - The finding the page shows.
 */
export async function ensureFindingOrReturnToScan(
  queryClient: QueryClient,
  scanId: string,
  findingId: string
) {
  try {
    await queryClient.ensureQueryData(findingOptions(findingId));
  } catch (error) {
    if (getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND) {
      throw redirect({
        to: '/dashboard/store-release-readiness/scan-results/$scanId',
        params: { scanId },
        replace: true,
      });
    }

    throw error;
  }
}
