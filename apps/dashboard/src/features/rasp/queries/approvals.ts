import { queryOptions } from '@tanstack/react-query';

import { RaspService } from '@irene/api/services/rasp';
import { raspKeys } from '@/features/rasp/queries/keys';

/** How often the approvals are read again while a page shows them. */
export const RASP_APPROVALS_REFRESH_MS = 15_000;

/** The cache keys of the Approvals section. */
export const raspApprovalsKeys = {
  all: (organizationId: string) => [...raspKeys.all(organizationId), 'approvals'] as const,
};

/**
 * Builds the query for the approvals waiting for a second operator, and those
 * already decided. It is read again every 15 seconds, as the console it
 * replaces read it, so a request another operator opens appears on its own.
 *
 * @param organizationId - The organization whose console it is.
 * @returns Query options resolving to both lists.
 */
export const raspApprovalsOptions = (organizationId: string) =>
  queryOptions({
    queryKey: raspApprovalsKeys.all(organizationId),
    queryFn: () => RaspService.getApprovals(organizationId),
    enabled: Boolean(organizationId),
    refetchInterval: RASP_APPROVALS_REFRESH_MS,
  });
