import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';

import type {
  ApiOrganizationAiSettings,
  ApiReport,
  ApiReportDownloadRequest,
  ApiReportPreview,
  ApiReportPreviewRequest,
} from '@irene/api/services/report';

import { OrganizationAiSettingsEndpoints, ReportEndpoints } from './endpoints';

/** Reads the reports Luna made, by report id: what they are, their rows run live, and their files. */
export default class ReportService {
  /**
   * Reads one report.
   *
   * @param id - The report.
   * @returns Its title, columns and charts.
   */
  public static readonly getReport = (id: number | string) =>
    apiRequest.get<ApiReport>(ReportEndpoints.detail(id), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Runs the report and returns a page of its rows, narrowed by filters, with the columns,
   * the filters on offer and every chart.
   *
   * @param id - The report.
   * @param body - The page and the filters.
   * @returns The page.
   */
  public static readonly previewReport = (id: number | string, body: ApiReportPreviewRequest) =>
    apiRequest.post<ApiReportPreview>(ReportEndpoints.preview(id), body, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Prepares the rows as a file, in the columns and with the filters shown.
   *
   * @param id - The report.
   * @param body - The columns, the format and the filters.
   * @returns A short-lived signed link to the file.
   */
  public static readonly getReportDownloadUrl = async (
    id: number | string,
    body: ApiReportDownloadRequest
  ) => {
    const response = await apiRequest.post<{ url: string }>(ReportEndpoints.downloadUrl(id), body);

    return response.url;
  };

  /**
   * Reads the organization's own AI settings, which decide whether reports can be
   * generated at all, beyond what the organization is entitled to.
   *
   * @param organizationId - The organization.
   * @returns Its AI settings.
   */
  public static readonly getOrganizationAiSettings = (organizationId: number | string) =>
    apiRequest.get<ApiOrganizationAiSettings>(
      OrganizationAiSettingsEndpoints.detail(organizationId),
      {
        signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
      }
    );
}
