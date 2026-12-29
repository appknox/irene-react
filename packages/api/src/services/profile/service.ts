import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiListResponse, ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiProfile,
  ApiProxySettings,
  ApiProxySettingsRequest,
  ApiRegulatoryPreference,
  ApiReportScanPreference,
  ApiScanAutomationPreference,
  ApiScanOptions,
  ApiVaNotifEmail,
  ApiVulnerabilityPreference,
  ApiVulnerabilityPreferenceRequest,
} from '@irene/api/services/profile';

import { ProfileEndpoints } from './endpoints';

/** Talks to a project's profile and the settings stored against it. */
export default class ProfileService {
  /**
   * Fetches the proxy a profile's dynamic scans are routed through.
   *
   * @param profileId - The profile to read, which a project names as its active one.
   * @returns The proxy, with an empty host and port where none is set.
   */
  public static readonly getProxySettings = (profileId: number | string) =>
    apiRequest.get<ApiProxySettings>(ProfileEndpoints.proxySettings(profileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Saves the proxy a profile's dynamic scans are routed through.
   *
   * @param profileId - The profile to save against.
   * @param settings - The host, the port, and whether scans are routed through it.
   * @returns The saved proxy.
   */
  public static readonly updateProxySettings = (
    profileId: number | string,
    settings: ApiProxySettingsRequest
  ) =>
    apiRequest.put<ApiProxySettings>(ProfileEndpoints.proxySettings(profileId), settings, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Clears the proxy, which is how a host and port are removed rather than emptied.
   *
   * @param profileId - The profile to clear against.
   */
  public static readonly deleteProxySettings = (profileId: number | string) =>
    apiRequest.delete<void>(ProfileEndpoints.proxySettings(profileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Fetches the hosts a profile's API capture is limited to.
   *
   * @param profileId - The profile to read.
   * @returns The filters, empty where capture is not limited.
   */
  public static readonly getApiScanOptions = (profileId: number | string) =>
    apiRequest.get<ApiScanOptions>(ProfileEndpoints.apiScanOptions(profileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Saves the hosts a profile's API capture is limited to.
   *
   * The whole list is sent, because the server replaces it rather than merging:
   * adding one host means sending the held filters and the new one together.
   *
   * @param profileId - The profile to save against.
   * @param filters - Every host capture is limited to.
   * @returns The saved options.
   */
  public static readonly updateApiScanOptions = (
    profileId: number | string,
    filters: readonly string[]
  ) =>
    apiRequest.put<ApiScanOptions>(
      ProfileEndpoints.apiScanOptions(profileId),
      { ds_api_capture_filters: filters },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Fetches whether an API scan follows a dynamic scan on its own.
   *
   * @param profileId - The profile to read.
   * @returns Whether it does.
   */
  public static readonly getApiScanAutomation = (profileId: number | string) =>
    apiRequest.get<ApiScanAutomationPreference>(ProfileEndpoints.apiScanAutomation(profileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Saves whether an API scan follows a dynamic scan on its own.
   *
   * @param profileId - The profile to save against.
   * @param enabled - Whether it should.
   * @returns The saved preference.
   */
  public static readonly updateApiScanAutomation = (profileId: number | string, enabled: boolean) =>
    apiRequest.put<ApiScanAutomationPreference>(
      ProfileEndpoints.apiScanAutomation(profileId),
      { api_scan_automation_enabled: enabled },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Fetches a project's profile, which carries its analysis settings.
   *
   * @param profileId - The profile to read, which a project names as its active one.
   * @returns The profile.
   */
  public static readonly getProfile = (profileId: number | string) =>
    apiRequest.get<ApiProfile>(ProfileEndpoints.detail(profileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Saves whether findings that were never tested are counted in the project's results.
   *
   * @param profileId - The profile to save against.
   * @param status - Whether they are counted.
   */
  public static readonly updateUnknownAnalysisStatus = (
    profileId: number | string,
    status: boolean
  ) =>
    apiRequest.put<void>(
      ProfileEndpoints.unknownAnalysisStatus(profileId),
      { status },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Saves which scan types a generated report covers.
   *
   * The whole set is sent, because the server replaces it rather than merging.
   *
   * @param profileId - The profile to save against.
   * @param preference - Every scan type and whether its findings are in the report.
   */
  public static readonly updateReportPreference = (
    profileId: number | string,
    preference: ApiReportScanPreference
  ) =>
    apiRequest.put<void>(ProfileEndpoints.reportPreference(profileId), preference, {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Sets one regulation's place in the project's reports, which stops it inheriting
   * the organization's answer.
   *
   * @param profileId - The profile to save against.
   * @param preference - The regulation to set.
   * @param value - Whether the regulation is shown.
   */
  public static readonly setRegulatoryPreference = (
    profileId: number | string,
    preference: ApiRegulatoryPreference,
    value: boolean
  ) =>
    apiRequest.put<void>(
      ProfileEndpoints.showPreference(profileId, preference),
      { value },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Clears one regulation's answer on this profile, so it inherits the organization's again.
   *
   * @param profileId - The profile to clear against.
   * @param preference - The regulation to clear.
   */
  public static readonly unsetRegulatoryPreference = (
    profileId: number | string,
    preference: ApiRegulatoryPreference
  ) =>
    apiRequest.delete<void>(ProfileEndpoints.showPreference(profileId, preference), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Saves whether KnoxIQ reviews a finding on its own or waits to be asked.
   *
   * @param profileId - The profile to save against.
   * @param status - Whether it reviews on its own.
   */
  public static readonly updateKnoxiqAutomatedTrigger = (
    profileId: number | string,
    status: boolean
  ) =>
    apiRequest.put<void>(
      ProfileEndpoints.knoxiqAutomatedTrigger(profileId),
      { status },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Fetches the severities this profile overrides vulnerabilities to.
   *
   * The endpoint is asked for no page, so it answers every override the profile
   * holds. The list is one row per vulnerability in the catalogue, which the
   * screen shows in full.
   *
   * @param profileId - The profile to read.
   * @returns Every override the profile holds.
   */
  public static readonly getVulnerabilityPreferences = async (profileId: number | string) => {
    const list = await apiRequest.get<ApiListResponse<ApiVulnerabilityPreference>>(
      ProfileEndpoints.vulnerabilityPreferences(profileId),
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

    return transformPaginatedResponse(list).items;
  };

  /**
   * Saves the severity this profile reports one vulnerability at.
   *
   * Sent as form fields rather than JSON: the endpoint reads an empty field as
   * no value, and refuses a JSON null for the reason, which is how an override
   * is cleared.
   *
   * @param profileId - The profile to save against.
   * @param vulnerabilityId - The vulnerability the override is against.
   * @param data - The severity and the reason, both null to clear the override.
   * @returns The saved override.
   */
  public static readonly updateVulnerabilityPreference = (
    profileId: number | string,
    vulnerabilityId: number | string,
    data: ApiVulnerabilityPreferenceRequest
  ) =>
    apiRequest.put<ApiVulnerabilityPreference>(
      ProfileEndpoints.vulnerabilityPreference(profileId, vulnerabilityId),
      new URLSearchParams({
        risk: data.risk === null ? '' : String(data.risk),
        comment: data.comment ?? '',
      }),
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Fetches the addresses told when a scan of this project finishes.
   *
   * @param profileId - The profile to read.
   * @param params - The page size and offset.
   * @returns The addresses on the page, and the total count.
   */
  public static readonly getVaNotifEmails = async (
    profileId: number | string,
    params: { limit: number; offset?: number }
  ) => {
    const page = await apiRequest.get<ApiPageEnvelope<ApiVaNotifEmail>>(
      ProfileEndpoints.vaNotifEmails(profileId),
      { params, signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Adds an address to tell when a scan of this project finishes.
   *
   * @param profileId - The profile to add against.
   * @param email - The address to add.
   * @returns The added address.
   */
  public static readonly addVaNotifEmail = (profileId: number | string, email: string) =>
    apiRequest.post<ApiVaNotifEmail>(
      ProfileEndpoints.vaNotifEmails(profileId),
      { email },
      { signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) }
    );

  /**
   * Stops telling one address when a scan of this project finishes.
   *
   * @param profileId - The profile to remove from.
   * @param emailId - The address to remove.
   */
  public static readonly deleteVaNotifEmail = (
    profileId: number | string,
    emailId: number | string
  ) =>
    apiRequest.delete<void>(ProfileEndpoints.vaNotifEmail(profileId, emailId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });
}
