import {
  transformPaginatedResponse,
  transformStoreReleaseReadinessFinding,
  transformStoreReleaseReadinessReport,
  transformStoreReleaseReadinessScan,
} from '@irene/api/utils/transforms';

import { tagRecordForCaching } from '@irene/api/normalization';
import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiStoreReleaseReadinessFinding,
  ApiStoreReleaseReadinessReport,
  ApiStoreReleaseReadinessScan,
  ApiStoreReleaseReadinessScanListParams,
} from '@irene/api/services/store-release-readiness';

import { StoreReleaseReadinessEndpoints } from './endpoints';

/** The signal a request carries: the caller's own when it gave one, else the shared timeout. */
const signalFor = (signal?: AbortSignal) => signal ?? AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS);

/** Talks to the endpoints behind the store release readiness scans and their reports. */
export default class StoreReleaseReadinessService {
  /**
   * Fetches one page of the account's scans.
   *
   * @param params - The page, and the filters to apply; one left out is not sent.
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The scans on that page, and the paging around them.
   */
  public static readonly listScans = async (
    params: ApiStoreReleaseReadinessScanListParams,
    signal?: AbortSignal
  ) => {
    const { limit, offset, search, platform, verdict } = params;

    const page = await apiRequest.get<ApiPageEnvelope<ApiStoreReleaseReadinessScan>>(
      StoreReleaseReadinessEndpoints.scans(),
      {
        params: {
          limit,
          offset,
          ...(search ? { search } : {}),
          ...(platform !== undefined ? { platform } : {}),
          ...(verdict !== undefined ? { verdict } : {}),
        },
        signal: signalFor(signal),
      }
    );

    const { items, ...paging } = transformPaginatedResponse(page);

    /* Each scan is tagged, so a scan the server names as it progresses is read again wherever it sits. */
    return {
      ...paging,
      items: items.map((scan) =>
        tagRecordForCaching(
          'store-release-readiness-scan',
          transformStoreReleaseReadinessScan(scan)
        )
      ),
    };
  };

  /**
   * Fetches one scan, with its findings.
   *
   * @param id - The scan to read.
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The scan.
   */
  public static readonly getScan = async (id: number | string, signal?: AbortSignal) =>
    tagRecordForCaching(
      'store-release-readiness-scan',
      transformStoreReleaseReadinessScan(
        await apiRequest.get<ApiStoreReleaseReadinessScan>(
          StoreReleaseReadinessEndpoints.scan(id),
          {
            signal: signalFor(signal),
          }
        )
      )
    );

  /**
   * Fetches one finding.
   *
   * @param id - The finding to read.
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The finding.
   */
  public static readonly getFinding = async (id: number | string, signal?: AbortSignal) =>
    transformStoreReleaseReadinessFinding(
      await apiRequest.get<ApiStoreReleaseReadinessFinding>(
        StoreReleaseReadinessEndpoints.finding(id),
        { signal: signalFor(signal) }
      )
    );

  /**
   * Marks a finding as overridden. The comment goes as given, so the caller
   * trims it.
   *
   * @param id - The finding to override.
   * @param comment - Why the finding is being overridden.
   */
  public static readonly overrideFinding = async (id: number | string, comment: string) => {
    await apiRequest.put<unknown>(
      StoreReleaseReadinessEndpoints.findingOverride(id),
      { comment },
      { signal: signalFor() }
    );
  };

  /**
   * Fetches the report of the scan run on one file.
   *
   * @param fileId - The file whose report to read.
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The report.
   */
  public static readonly getFileReport = async (fileId: number | string, signal?: AbortSignal) =>
    tagRecordForCaching(
      'store-release-readiness-report',
      transformStoreReleaseReadinessReport(
        await apiRequest.get<ApiStoreReleaseReadinessReport>(
          StoreReleaseReadinessEndpoints.fileReport(fileId),
          { signal: signalFor(signal) }
        )
      )
    );

  /**
   * Starts building a report's PDF.
   *
   * @param reportId - The report to build the PDF of.
   * @returns Whether the server accepted the request.
   */
  public static readonly generateReport = (reportId: number | string) =>
    apiRequest.post<{ success: boolean }>(
      StoreReleaseReadinessEndpoints.reportGenerate(reportId),
      undefined,
      { signal: signalFor() }
    );

  /**
   * Asks where a finished report's PDF can be downloaded from.
   *
   * @param reportId - The report to download.
   * @returns The URL to download it from.
   */
  public static readonly getReportDownloadUrl = (reportId: number | string) =>
    apiRequest.get<{ url: string }>(StoreReleaseReadinessEndpoints.reportDownloadUrl(reportId), {
      signal: signalFor(),
    });

  /** Tells support the account wants store release readiness switched on. */
  public static readonly requestFeature = async () => {
    await apiRequest.post<unknown>(StoreReleaseReadinessEndpoints.featureRequest(), undefined, {
      signal: signalFor(),
    });
  };
}
