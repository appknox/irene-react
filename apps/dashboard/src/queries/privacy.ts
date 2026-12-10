import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { ENUMS } from '@irene/enums';
import { PrivacyService } from '@irene/api/services/privacy';

import type {
  ApiPrivacyFindingsListRequest,
  ApiPrivacyProjectListRequest,
} from '@irene/api/services/privacy';

/** The cache keys for the privacy module. */
export const privacyKeys = {
  all: () => ['privacy'] as const,

  projects: (params: ApiPrivacyProjectListRequest) =>
    [...privacyKeys.all(), 'projects', params] as const,

  project: (id: number | string) => [...privacyKeys.all(), 'project', id] as const,

  fileReport: (fileId: number | string) =>
    [...privacyKeys.all(), 'file-report', fileId] as const,

  trackerRequest: (fileId: number | string) =>
    [...privacyKeys.all(), 'tracker-request', fileId] as const,

  trackers: (requestId: number | string, params: ApiPrivacyFindingsListRequest) =>
    [...privacyKeys.all(), 'trackers', requestId, params] as const,

  permissionRequest: (fileId: number | string) =>
    [...privacyKeys.all(), 'permission-request', fileId] as const,

  permissions: (requestId: number | string, params: ApiPrivacyFindingsListRequest) =>
    [...privacyKeys.all(), 'permissions', requestId, params] as const,

  piiRequest: (fileId: number | string) => [...privacyKeys.all(), 'pii-request', fileId] as const,
  piiData: (requestId: number | string) => [...privacyKeys.all(), 'pii-data', requestId] as const,

  geoRequest: (fileId: number | string) => [...privacyKeys.all(), 'geo-request', fileId] as const,
  geoData: (requestId: number | string) => [...privacyKeys.all(), 'geo-data', requestId] as const,

  piiSettings: () => [...privacyKeys.all(), 'pii-settings'] as const,
  geoSettings: () => [...privacyKeys.all(), 'geo-settings'] as const,
};

/**
 * Builds the query for a page of the apps the privacy module reports on.
 *
 * @param params - The page size, offset, package-name search and platform filter.
 * @returns Query options resolving to the rows on the page and the total count.
 */
export const privacyProjectsOptions = (params: ApiPrivacyProjectListRequest) =>
  queryOptions({
    queryKey: privacyKeys.projects(params),
    queryFn: () => PrivacyService.getPrivacyProjects(params),

    /*
      The page being read stays on screen while the next one is fetched. Without
      it a search or a page turn empties the list, which takes the pagination bar
      down with it and puts the table back to its placeholder on every keystroke
      the reader settles on.
    */
    placeholderData: keepPreviousData,
  });

/**
 * Builds the query for one app's privacy record.
 *
 * @param id - The privacy project id.
 * @returns Query options resolving to the record.
 */
export const privacyProjectOptions = (id: number | string) =>
  queryOptions({
    queryKey: privacyKeys.project(id),
    queryFn: () => PrivacyService.getPrivacyProject(id),
  });

/**
 * Builds the query for the privacy report covering one file.
 *
 * @param fileId - The file the report covers.
 * @returns Query options resolving to the report and how far its PDF has got.
 */
export const filePrivacyReportOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: privacyKeys.fileReport(fileId),
    queryFn: () => PrivacyService.getFilePrivacyReport(fileId),
  });

/**
 * Builds the query for whether the tracker scan has run for a file.
 *
 * @param fileId - The file the scan covers.
 * @returns Query options resolving to the scan.
 */
export const trackerRequestOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: privacyKeys.trackerRequest(fileId),
    queryFn: () => PrivacyService.getTrackerRequest(fileId),
    retry: false,
  });

/**
 * Builds the query for a page of the trackers one scan found.
 *
 * Asked for only once the scan has succeeded: the findings do not exist until then.
 *
 * @param requestId - The tracker scan, absent until it has been read.
 * @param params - The page size and offset.
 * @param hasSucceeded - Whether the scan finished with findings to read.
 * @returns Query options resolving to the trackers on the page.
 */
export const trackersOptions = (
  requestId: number | undefined,
  params: ApiPrivacyFindingsListRequest,
  hasSucceeded: boolean
) =>
  queryOptions({
    queryKey: privacyKeys.trackers(requestId ?? 'none', params),
    queryFn: () => PrivacyService.getTrackers(requestId ?? '', params),
    enabled: Boolean(requestId) && hasSucceeded,
  });

/**
 * Builds the query for whether the permission scan has run for a file.
 *
 * @param fileId - The file the scan covers.
 * @returns Query options resolving to the scan.
 */
export const permissionRequestOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: privacyKeys.permissionRequest(fileId),
    queryFn: () => PrivacyService.getPermissionRequest(fileId),
    retry: false,
  });

/**
 * Builds the query for a page of the dangerous permissions one scan found.
 *
 * @param requestId - The permission scan, absent until it has been read.
 * @param params - The page size and offset.
 * @param hasSucceeded - Whether the scan finished with findings to read.
 * @returns Query options resolving to the permissions on the page.
 */
export const dangerousPermissionsOptions = (
  requestId: number | undefined,
  params: ApiPrivacyFindingsListRequest,
  hasSucceeded: boolean
) =>
  queryOptions({
    queryKey: privacyKeys.permissions(requestId ?? 'none', params),
    queryFn: () => PrivacyService.getDangerousPermissions(requestId ?? '', params),
    enabled: Boolean(requestId) && hasSucceeded,
  });

/**
 * Builds the query for whether the PII scan has run for a file.
 *
 * A file with no PII scan answers 404, which is not an error: it means the scan
 * has not been asked for. The caller reads that from the query's own error.
 *
 * @param fileId - The file the scan covers.
 * @param isEnabled - Whether PII is on for this organization at all.
 * @returns Query options resolving to the scan.
 */
export const piiRequestOptions = (fileId: number | string, isEnabled: boolean) =>
  queryOptions({
    queryKey: privacyKeys.piiRequest(fileId),
    queryFn: () => PrivacyService.getPiiRequest(fileId),
    enabled: isEnabled,
    retry: false,
  });

/**
 * Builds the query for the personal data one scan found.
 *
 * @param requestId - The PII scan, absent until it has been read.
 * @param hasFindings - Whether the scan finished with findings to read.
 * @returns Query options resolving to every category found.
 */
export const piiDataOptions = (requestId: number | undefined, hasFindings: boolean) =>
  queryOptions({
    queryKey: privacyKeys.piiData(requestId ?? 'none'),
    queryFn: () => PrivacyService.getPiiData(requestId ?? ''),
    enabled: Boolean(requestId) && hasFindings,
  });

/**
 * Builds the query for whether the server-location scan has run for a file.
 *
 * @param fileId - The file the scan covers.
 * @returns Query options resolving to the scan.
 */
export const geoRequestOptions = (fileId: number | string) =>
  queryOptions({
    queryKey: privacyKeys.geoRequest(fileId),
    queryFn: () => PrivacyService.getGeoRequest(fileId),
    retry: false,
  });

/**
 * Builds the query for the server locations one scan found.
 *
 * @param requestId - The server-location scan, absent until it has been read.
 * @param hasFindings - Whether the scan finished with findings to read.
 * @returns Query options resolving to every country found.
 */
export const geoDataOptions = (requestId: number | undefined, hasFindings: boolean) =>
  queryOptions({
    queryKey: privacyKeys.geoData(requestId ?? 'none'),
    queryFn: () => PrivacyService.getGeoData(requestId ?? ''),
    enabled: Boolean(requestId) && hasFindings,
  });

/**
 * Builds the query for what the organization counts as personally identifiable information.
 *
 * @returns Query options resolving to the PII settings.
 */
export const privacyPiiSettingsOptions = () =>
  queryOptions({
    queryKey: privacyKeys.piiSettings(),
    queryFn: () => PrivacyService.getPiiSettings(),
  });

/**
 * Builds the query for which server locations the organization treats as a concern.
 *
 * @returns Query options resolving to the server-location settings.
 */
export const privacyGeoSettingsOptions = () =>
  queryOptions({
    queryKey: privacyKeys.geoSettings(),
    queryFn: () => PrivacyService.getGeoSettings(),
  });

/** The scan states that mean there are findings to read. */
export const SCAN_SUCCEEDED: number[] = [
  ENUMS.PM_PII_STATUS.SUCCESS,
  ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS,
];

/**
 * Whether a scan finished with findings to read.
 *
 * Trackers and permissions number their states the same way PII does, so one
 * reading serves all four.
 *
 * @param status - The scan's state, absent until the scan has been read.
 * @returns Whether its findings can be asked for.
 */
export const hasScanFindings = (status?: number) =>
  status !== undefined && SCAN_SUCCEEDED.includes(status);
