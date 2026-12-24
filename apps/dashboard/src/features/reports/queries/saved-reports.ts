import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { SavedReportService, type ApiReportFilterSection } from '@irene/api/services/saved-report';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';

/** How many saved reports the list asks for at once; Luna lets an account keep 50. */
export const SAVED_REPORTS_PAGE_SIZE = 50;

/** The cache keys for the account's saved reports. */
export const savedReportKeys = {
  all: () => ['saved-report'] as const,
  lists: () => [...savedReportKeys.all(), 'list'] as const,
  detail: (id: number) => [...savedReportKeys.all(), 'detail', id] as const,
  previews: (id: number) => [...savedReportKeys.all(), 'preview', id] as const,
  preview: (
    id: number,
    page: { limit: number; offset: number },
    filters: ApiReportFilterSection[]
  ) => [...savedReportKeys.previews(id), page.limit, page.offset, JSON.stringify(filters)] as const,
};

/**
 * Builds the query for every report the account saved.
 *
 * An account keeps at most 50, so one page holds them all, and the Saved
 * reports page searches and sorts them in the browser, as you type.
 *
 * @returns Query options resolving to the reports, pinned first.
 */
export const savedReportsOptions = () =>
  queryOptions({
    queryKey: savedReportKeys.lists(),
    queryFn: () =>
      SavedReportService.getSavedReports({ limit: SAVED_REPORTS_PAGE_SIZE, offset: 0 }),
  });

/**
 * Builds the query for one saved report. A 404 is the answer (deleted, or
 * never the account's), so it is not retried.
 *
 * @param id - The saved report.
 * @returns Query options resolving to the report.
 */
export const savedReportOptions = (id: number) =>
  queryOptions({
    queryKey: savedReportKeys.detail(id),
    queryFn: () => SavedReportService.getSavedReport(id),
    retry: (failureCount, error) =>
      getApiErrorStatus(error) !== HTTP_STATUS_CODES.NOT_FOUND && failureCount < 2,
  });

/**
 * Builds the query for one page of a saved report's rows, narrowed by the
 * filters on screen. The report is run again for today when it is read, and
 * Luna caches the answer for five minutes.
 *
 * @param id - The saved report.
 * @param page - The page size and first row.
 * @param filters - The filter sections applied.
 * @returns Query options resolving to the page, with the chart's rows.
 */
export const savedReportPreviewOptions = (
  id: number,
  page: { limit: number; offset: number },
  filters: ApiReportFilterSection[]
) =>
  queryOptions({
    queryKey: savedReportKeys.preview(id, page, filters),
    queryFn: () => SavedReportService.previewSavedReport(id, { ...page, filter_details: filters }),
    placeholderData: keepPreviousData,
  });
