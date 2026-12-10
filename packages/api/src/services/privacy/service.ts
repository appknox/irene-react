import { apiRequest } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiDangerousPermission,
  ApiGeoLocation,
  ApiPermissionRequest,
  ApiPii,
  ApiPrivacyFindingsListRequest,
  ApiPrivacyGeoSettings,
  ApiPrivacyPiiSettings,
  ApiPrivacyProject,
  ApiPrivacyProjectListRequest,
  ApiPrivacyProjectUpdateRequest,
  ApiPrivacyReport,
  ApiPrivacyReportDownload,
  ApiPrivacyScanRequest,
  ApiPrivacySettingsScanRequest,
  ApiPrivacySettingsUpdateRequest,
  ApiPrivacySuccess,
  ApiTracker,
  ApiTrackerRequest,
} from '@irene/api/services/privacy';

import { PrivacyEndpoints } from './config';

/*
  The privacy endpoints send these states as strings, while the rest of the app
  reads them as the numbers the enums name. They are read as numbers here, where
  the response first arrives, rather than at every place one is compared.
*/

/**
 * Reads one app's scan state as a number.
 *
 * @param privacyProject - The row as the server sent it.
 * @returns The row, with its scan state as a number.
 */
const readProjectStatus = (privacyProject: ApiPrivacyProject): ApiPrivacyProject => ({
  ...privacyProject,
  latest_file_privacy_analysis_status: Number(privacyProject.latest_file_privacy_analysis_status),
});

/**
 * Reads one scan's state as a number.
 *
 * @param request - The scan as the server sent it.
 * @returns The scan, with its state as a number.
 */
const readScanStatus = <T extends ApiPrivacyScanRequest>(request: T): T => ({
  ...request,
  status: Number(request.status),
});

/** Talks to the privacy module endpoints. */
export default class PrivacyService {
  /**
   * Fetches a page of the apps the privacy module reports on.
   *
   * @param params - The page size, offset, package-name search and platform filter.
   * @returns The rows on the page, the total count, and whether more pages exist either side.
   */
  public static readonly getPrivacyProjects = async (params: ApiPrivacyProjectListRequest) => {
    const url = PrivacyEndpoints.projects();
    const page = await apiRequest.get<ApiPageEnvelope<ApiPrivacyProject>>(url, { params });
    const projects = transformPaginatedResponse(page);

    return { ...projects, items: projects.items.map(readProjectStatus) };
  };

  /**
   * Fetches one app's privacy record.
   *
   * @param id - The privacy project id.
   * @returns The record.
   */
  public static readonly getPrivacyProject = async (id: number | string) =>
    readProjectStatus(await apiRequest.get<ApiPrivacyProject>(PrivacyEndpoints.project(id)));

  /**
   * Clears the marks that say an app's findings have changed since they were last read.
   *
   * @param id - The privacy project id.
   * @param data - The marks to clear.
   * @returns The record as it now stands.
   */
  public static readonly updatePrivacyProject = async (
    id: number | string,
    data: ApiPrivacyProjectUpdateRequest
  ) =>
    readProjectStatus(
      await apiRequest.patch<ApiPrivacyProject>(PrivacyEndpoints.project(id), data)
    );

  /**
   * Says the reader has seen everything new on an app, so it stops being marked.
   *
   * @param id - The privacy project id.
   * @returns Whether the server accepted it.
   */
  public static readonly markPrivacyProjectSeen = (id: number | string) =>
    apiRequest.post<ApiPrivacySuccess>(PrivacyEndpoints.markProjectSeen(id), {});

  /**
   * Fetches the privacy report for one file.
   *
   * @param fileId - The file the report covers.
   * @returns The report and how far its PDF has got.
   */
  public static readonly getFilePrivacyReport = (fileId: number | string) =>
    apiRequest.get<ApiPrivacyReport>(PrivacyEndpoints.fileReport(fileId));

  /**
   * Creates the privacy report for a file that has none yet.
   *
   * @param fileId - The file to report on.
   * @returns The report the server created.
   */
  public static readonly createFilePrivacyReport = (fileId: number | string) =>
    apiRequest.post<ApiPrivacyReport>(PrivacyEndpoints.fileReport(fileId), {});

  /**
   * Asks the server to build the PDF for a report.
   *
   * @param reportId - The report to build.
   * @returns Whether the server accepted the request.
   */
  public static readonly generatePrivacyReport = (reportId: number | string) =>
    apiRequest.post<ApiPrivacySuccess>(PrivacyEndpoints.generateReport(reportId), {});

  /**
   * Fetches the link a built report PDF is downloaded from.
   *
   * @param reportId - The report to download.
   * @returns The download link, which the server expires shortly after issuing.
   */
  public static readonly getPrivacyReportDownloadUrl = (reportId: number | string) =>
    apiRequest.get<ApiPrivacyReportDownload>(PrivacyEndpoints.reportDownloadUrl(reportId));

  /**
   * Fetches what the organization counts as personally identifiable information.
   *
   * @returns The PII settings.
   */
  public static readonly getPiiSettings = () =>
    apiRequest.get<ApiPrivacyPiiSettings>(PrivacyEndpoints.piiSettings());

  /**
   * Saves a change to the PII settings.
   *
   * @param id - The settings id the server gave.
   * @param data - The parameters that changed.
   * @returns Whether the server accepted the change.
   */
  public static readonly savePiiSettings = (
    id: number | string,
    data: ApiPrivacySettingsUpdateRequest
  ) => apiRequest.put<ApiPrivacySuccess>(PrivacyEndpoints.piiSetting(id), data);

  /**
   * Fetches which server locations the organization treats as a concern.
   *
   * @returns The server-location settings.
   */
  public static readonly getGeoSettings = () =>
    apiRequest.get<ApiPrivacyGeoSettings>(PrivacyEndpoints.geoSettings());

  /**
   * Saves a change to the server-location settings.
   *
   * @param id - The settings id the server gave.
   * @param data - The parameters that changed.
   * @returns Whether the server accepted the change.
   */
  public static readonly saveGeoSettings = (
    id: number | string,
    data: ApiPrivacySettingsUpdateRequest
  ) => apiRequest.put<ApiPrivacySuccess>(PrivacyEndpoints.geoSetting(id), data);

  /**
   * Fetches whether the tracker scan has run for a file.
   *
   * @param fileId - The file the scan covers.
   * @returns The scan, whose id names its findings.
   */
  public static readonly getTrackerRequest = (fileId: number | string) =>
    apiRequest.get<ApiTrackerRequest>(PrivacyEndpoints.trackerRequest(fileId));

  /**
   * Fetches a page of the trackers one scan found.
   *
   * @param requestId - The tracker scan the findings belong to.
   * @param params - The page size and offset.
   * @returns The trackers on the page, and how many there are in all.
   */
  public static readonly getTrackers = async (
    requestId: number | string,
    params: ApiPrivacyFindingsListRequest
  ) => {
    const url = PrivacyEndpoints.trackerData(requestId);
    const page = await apiRequest.get<ApiPageEnvelope<ApiTracker>>(url, { params });

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches whether the permission scan has run for a file.
   *
   * @param fileId - The file the scan covers.
   * @returns The scan, whose id names its findings.
   */
  public static readonly getPermissionRequest = (fileId: number | string) =>
    apiRequest.get<ApiPermissionRequest>(PrivacyEndpoints.permissionRequest(fileId));

  /**
   * Fetches a page of the dangerous permissions one scan found.
   *
   * @param requestId - The permission scan the findings belong to.
   * @param params - The page size and offset.
   * @returns The permissions on the page, and how many there are in all.
   */
  public static readonly getDangerousPermissions = async (
    requestId: number | string,
    params: ApiPrivacyFindingsListRequest
  ) => {
    const url = PrivacyEndpoints.permissionData(requestId);
    const page = await apiRequest.get<ApiPageEnvelope<ApiDangerousPermission>>(url, { params });

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches whether the PII scan has run for a file.
   *
   * @param fileId - The file the scan covers.
   * @returns The scan, whose id names its findings.
   */
  public static readonly getPiiRequest = async (fileId: number | string) =>
    readScanStatus(
      await apiRequest.get<ApiPrivacySettingsScanRequest>(PrivacyEndpoints.piiRequest(fileId))
    );

  /**
   * Fetches the personal data one scan found.
   *
   * Answered whole rather than by the page: the list is one row per category,
   * and the categories are few.
   *
   * @param requestId - The PII scan the findings belong to.
   * @returns Every category found, each with its instances.
   */
  public static readonly getPiiData = async (requestId: number | string) => {
    const url = PrivacyEndpoints.piiData(requestId);
    const page = await apiRequest.get<ApiPageEnvelope<ApiPii>>(url);

    return transformPaginatedResponse(page);
  };

  /**
   * Says the reader has seen one category of personal data.
   *
   * @param requestId - The PII scan the category belongs to.
   * @param type - The category, as the scan names it.
   * @returns Whether the server accepted it.
   */
  public static readonly markPiiTypeSeen = (requestId: number | string, type: string) =>
    apiRequest.post<ApiPrivacySuccess>(PrivacyEndpoints.markPiiTypeSeen(requestId), { type });

  /**
   * Fetches whether the server-location scan has run for a file.
   *
   * @param fileId - The file the scan covers.
   * @returns The scan, whose id names its findings.
   */
  public static readonly getGeoRequest = async (fileId: number | string) =>
    readScanStatus(
      await apiRequest.get<ApiPrivacySettingsScanRequest>(PrivacyEndpoints.geoRequest(fileId))
    );

  /**
   * Fetches the server locations one scan found.
   *
   * Answered whole rather than by the page: the map draws every country at
   * once, so a page of them would draw an incomplete map.
   *
   * @param requestId - The server-location scan the findings belong to.
   * @returns Every country found, each with the hosts reached there.
   */
  public static readonly getGeoData = async (requestId: number | string) => {
    const url = PrivacyEndpoints.geoData(requestId);
    const page = await apiRequest.get<ApiPageEnvelope<ApiGeoLocation>>(url);

    return transformPaginatedResponse(page);
  };

  /**
   * Asks support to turn the privacy module on for this organization.
   *
   * @returns Whether the request was taken.
   */
  public static readonly requestPrivacyModule = () =>
    apiRequest.post<ApiPrivacySuccess>(PrivacyEndpoints.featureRequest(), {});
}
