import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { ReportService } from '@irene/api/services/report';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import type { ApiTurn } from '@irene/api/services/conversation';
import type { ApiReportFilterSection } from '@irene/api/services/saved-report';

import { apiReportChatSource } from '@/features/reports/actions/chat/api';
import type { ConversationProgress } from '@/features/reports/utils/chat/events';

/** How often a running conversation's events are read, so the chat's progress keeps up. */
export const EVENTS_POLL_MS = 1000;

/** The cache keys for AI reporting's reports. */
export const reportKeys = {
  all: () => ['report'] as const,
  detail: (id: number) => [...reportKeys.all(), 'detail', id] as const,
  preview: (
    id: number,
    page: { limit: number; offset: number },
    filters: ApiReportFilterSection[]
  ) =>
    [...reportKeys.all(), 'preview', id, page.limit, page.offset, JSON.stringify(filters)] as const,
};

/** The cache keys for the organization's own AI settings. */
export const organizationAiSettingsKeys = {
  all: () => ['organization-ai-settings'] as const,
  detail: (organizationId: number | string) =>
    [...organizationAiSettingsKeys.all(), organizationId] as const,
};

/** The cache keys for the report chat's conversations. */
export const conversationKeys = {
  all: () => ['report-conversation'] as const,
  detail: (id: string) => [...conversationKeys.all(), id] as const,
  /** What the steps of each turn were, from the events: they are not part of the conversation. */
  progress: (id: string) => [...conversationKeys.detail(id), 'progress'] as const,
  /** The polled read of the events, which a send invalidates so the next read comes at once. */
  poll: (id: string) => [...conversationKeys.progress(id), 'poll'] as const,
};

/** What the cursor is before any event has been read. */
export const NO_PROGRESS: ConversationProgress = { after: 0, steps: {}, kinds: {} };

/**
 * Whether Luna has finished with a turn, either way.
 *
 * @param turn - The turn.
 * @returns True once it is completed or failed.
 */
export const isTurnDone = (turn: ApiTurn) =>
  turn.status === ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED ||
  turn.status === ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED;

/** A 404 is the answer (not the account's, or gone), so it is not retried. */
const retryUnlessNotFound = (failureCount: number, error: unknown) =>
  getApiErrorStatus(error) !== HTTP_STATUS_CODES.NOT_FOUND && failureCount < 2;

/**
 * Builds the query for one report: its title, columns and charts.
 *
 * @param id - The report.
 * @returns Query options resolving to the report.
 */
export const reportOptions = (id: number) =>
  queryOptions({
    queryKey: reportKeys.detail(id),
    queryFn: () => apiReportChatSource.report(id),
    retry: retryUnlessNotFound,
  });

/**
 * Builds the query for one page of a report, narrowed by filters. The report is
 * run live, and the previous page stays on screen while the next loads.
 *
 * @param id - The report.
 * @param page - The page size and first row.
 * @param filters - The filter sections applied.
 * @returns Query options resolving to the page.
 */
export const reportPreviewOptions = (
  id: number,
  page: { limit: number; offset: number },
  filters: ApiReportFilterSection[]
) =>
  queryOptions({
    queryKey: reportKeys.preview(id, page, filters),
    queryFn: () => apiReportChatSource.preview(id, { ...page, filter_details: filters }),
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for one conversation with all its turns and messages.
 *
 * @param id - The conversation.
 * @returns Query options resolving to the conversation.
 */
export const conversationOptions = (id: string) =>
  queryOptions({
    queryKey: conversationKeys.detail(id),
    queryFn: () => apiReportChatSource.conversation(id),
    refetchOnWindowFocus: false,
    retry: retryUnlessNotFound,
  });

/**
 * Builds the query for the organization's own AI settings, which decide whether
 * reports can be generated, beyond what the organization is entitled to.
 *
 * @param organizationId - The organization.
 * @returns Query options resolving to its AI settings.
 */
export const organizationAiSettingsOptions = (organizationId: number | string) =>
  queryOptions({
    queryKey: organizationAiSettingsKeys.detail(organizationId),
    queryFn: () => ReportService.getOrganizationAiSettings(organizationId),
  });

/**
 * Builds the query that holds a conversation's progress: the steps of each turn
 * and the cursor into its events. Nothing fetches it; the event transport writes
 * it as events arrive, and reading it through a query re-renders the chat when
 * they do.
 *
 * @param id - The conversation.
 * @returns Query options resolving to the progress, empty until an event is applied.
 */
export const conversationProgressOptions = (id: string) =>
  queryOptions({
    queryKey: conversationKeys.progress(id),
    queryFn: () => NO_PROGRESS,
    staleTime: Infinity,
  });

/**
 * Builds the query that polls a conversation's events. Its answer is only the
 * cursor reached; `read` applies the events to the cached conversation as it
 * goes. It is never kept once unused, and focus does not refetch it.
 *
 * @param id - The conversation.
 * @param read - Reads the events after the cursor, applies them, and resolves to the next cursor.
 * @returns Query options resolving to the cursor.
 */
export const conversationPollOptions = (id: string, read: () => Promise<number>) =>
  queryOptions({
    queryKey: conversationKeys.poll(id),
    queryFn: read,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
