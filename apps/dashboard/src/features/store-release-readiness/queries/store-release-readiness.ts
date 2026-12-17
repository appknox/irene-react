import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { FileService } from '@irene/api/services/file';
import { StoreReleaseReadinessService } from '@irene/api/services/store-release-readiness';
import { ENUMS } from '@irene/enums';
import { ALL_FILTER } from '@/features/store-release-readiness/schemas/list-search';

/**
 * The filters and page of the scan list.
 *
 * `platform` and `verdict` are `-1` while the filter is left on "all".
 */
export type ScanListParams = {
  limit: number;
  offset: number;
  query: string;
  platform: number;
  verdict: number;
};

/**
 * The cache keys for store release readiness.
 *
 * Every key starts with `all()`, so one call can drop everything held for the
 * feature.
 */
export const storeReleaseReadinessKeys = {
  all: () => ['store-release-readiness'] as const,
  scans: () => [...storeReleaseReadinessKeys.all(), 'scans'] as const,
  scanList: (params: ScanListParams) => [...storeReleaseReadinessKeys.scans(), params] as const,
  scan: (id: number | string) => [...storeReleaseReadinessKeys.all(), 'scan', id] as const,
  finding: (id: number | string) => [...storeReleaseReadinessKeys.all(), 'finding', id] as const,
  fileReport: (fileId: number | string) =>
    [...storeReleaseReadinessKeys.all(), 'file-report', fileId] as const,
  file: (id: number | string) => [...storeReleaseReadinessKeys.all(), 'file', id] as const,
};

/**
 * Narrows a platform filter to the platform the service takes.
 *
 * @param platform - The filter's value; `-1` means every platform.
 * @returns The platform, or nothing when the filter is on "all" or unknown.
 */
const platformFilter = (platform: number) =>
  platform === ALL_FILTER ? undefined : ENUMS.PLATFORM.BASE_VALUES.find((p) => p === platform);

/**
 * Narrows a verdict filter to the verdict the service takes.
 *
 * @param verdict - The filter's value; `-1` means every verdict.
 * @returns The verdict, or nothing when the filter is on "all" or unknown.
 */
const verdictFilter = (verdict: number) =>
  verdict === ALL_FILTER
    ? undefined
    : ENUMS.STORE_RELEASE_VERDICT.BASE_VALUES.find((v) => v === verdict);

/**
 * Builds the query behind the scan list.
 *
 * A filter left on "all" (`-1`) is not sent. The previous page stays on screen
 * while the next one loads.
 *
 * @param params - The page and filters to read.
 * @returns Query options resolving to a page of scans.
 */
export const scanListOptions = (params: ScanListParams) =>
  queryOptions({
    queryKey: storeReleaseReadinessKeys.scanList(params),
    queryFn: ({ signal }) =>
      StoreReleaseReadinessService.listScans(
        {
          limit: params.limit,
          offset: params.offset,
          search: params.query,
          platform: platformFilter(params.platform),
          verdict: verdictFilter(params.verdict),
        },
        signal
      ),
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query behind one scan's page.
 *
 * @param scanId - The scan to read.
 * @returns Query options resolving to the scan with its findings.
 */
export const scanOptions = (scanId: number | string) =>
  queryOptions({
    queryKey: storeReleaseReadinessKeys.scan(scanId),
    queryFn: ({ signal }) => StoreReleaseReadinessService.getScan(scanId, signal),
  });

/**
 * Builds the query behind one finding.
 *
 * @param findingId - The finding to read.
 * @returns Query options resolving to the finding.
 */
export const findingOptions = (findingId: number | string) =>
  queryOptions({
    queryKey: storeReleaseReadinessKeys.finding(findingId),
    queryFn: ({ signal }) => StoreReleaseReadinessService.getFinding(findingId, signal),
  });

/**
 * Builds the query behind the report of the scan run on a file.
 *
 * @param fileId - The file whose report to read.
 * @returns Query options resolving to the report.
 */
export const fileReportOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: storeReleaseReadinessKeys.fileReport(fileId),
    queryFn: ({ signal }) => StoreReleaseReadinessService.getFileReport(fileId, signal),
  });

/**
 * Builds the query behind the file a report belongs to.
 *
 * @param fileId - The file to read.
 * @returns Query options resolving to the file's summary.
 */
export const fileOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: storeReleaseReadinessKeys.file(fileId),
    queryFn: ({ signal }) => FileService.getFile(fileId, signal),
  });

/**
 * Overrides a finding with a comment.
 *
 * On success the finding and its scan are read again, so the page shows the
 * override; the scan list is left alone.
 *
 * @param findingId - The finding to override.
 * @param scanId - The scan the finding belongs to.
 * @returns A mutation taking the comment, passed to the service as given.
 */
export const useOverrideFindingMutation = (findingId: number | string, scanId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (comment: string) =>
      StoreReleaseReadinessService.overrideFinding(findingId, comment),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: storeReleaseReadinessKeys.finding(findingId) }),
        queryClient.invalidateQueries({ queryKey: storeReleaseReadinessKeys.scan(scanId) }),
      ]);
    },
  });
};

/**
 * Starts building a report's PDF.
 *
 * On success the file's report is fetched again, so its PDF status shows.
 *
 * @param fileId - The file the report belongs to.
 * @returns A mutation taking the report's id.
 */
export const useGenerateReportMutation = (fileId: number | string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reportId: number | string) =>
      StoreReleaseReadinessService.generateReport(reportId),

    onSuccess: () =>
      queryClient.refetchQueries({ queryKey: storeReleaseReadinessKeys.fileReport(fileId) }),
  });
};

/**
 * Asks where a finished report's PDF is, and opens it in a new tab.
 *
 * @returns A mutation taking the report's id.
 */
export const useDownloadReportMutation = () =>
  useMutation({
    mutationFn: (reportId: number | string) =>
      StoreReleaseReadinessService.getReportDownloadUrl(reportId),

    onSuccess: ({ url }) => window.open(url, '_blank', 'noopener'),
  });

/**
 * Tells support the account wants store release readiness switched on.
 *
 * @returns A mutation taking no arguments.
 */
export const useRequestFeatureMutation = () =>
  useMutation({ mutationFn: () => StoreReleaseReadinessService.requestFeature() });
