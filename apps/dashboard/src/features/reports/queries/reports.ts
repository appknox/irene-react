import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { ReportService } from '@irene/api/services/report';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import type { ApiTurn } from '@irene/api/services/conversation';
import type { ApiReportFilterSection } from '@irene/api/services/saved-report';

import { getReportChatSource } from '@/features/reports/chat/data-source';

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
  aiSettings: (organizationId: number | string) =>
    ['organization-ai-settings', organizationId] as const,
};

/** The cache keys for the report chat's conversations. */
export const conversationKeys = {
  all: () => ['report-conversation'] as const,
  detail: (id: string) => [...conversationKeys.all(), id] as const,
  /** What the steps of each turn were, from the events: they are not part of the conversation. */
  progress: (id: string) => [...conversationKeys.detail(id), 'progress'] as const,
};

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
    queryFn: () => getReportChatSource().report(id),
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
    queryFn: () => getReportChatSource().preview(id, { ...page, filter_details: filters }),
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
    queryFn: () => getReportChatSource().conversation(id),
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
    queryKey: reportKeys.aiSettings(organizationId),
    queryFn: () => ReportService.getOrganizationAiSettings(organizationId),
  });
