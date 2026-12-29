import { API_NAMESPACES } from '@irene/api/namespaces';

/** Paths for a project's profile and the settings that hang off it. */
export const ProfileEndpoints = {
  /** The proxy a dynamic scan is routed through, one per profile. */
  proxySettings: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/proxy_settings` as const,

  /** The options a dynamic scan's API capture runs under, which hold the URL filters. */
  apiScanOptions: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/api_scan_options` as const,

  /** Whether an API scan is started automatically once a dynamic scan finishes. */
  apiScanAutomation: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/apiscanautomation_preference` as const,

  /** One profile, which holds a project's analysis settings. */
  detail: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}` as const,

  /** Whether findings that were never tested are counted in the project's results. */
  unknownAnalysisStatus: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/unknown_analysis_status` as const,

  /** Which scan types a generated report covers. */
  reportPreference: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/report_preference` as const,

  /** One regulation's place in a report, which a profile either sets or inherits. */
  showPreference: (profileId: number | string, preference: string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/show_${preference}` as const,

  /** Whether KnoxIQ reviews a finding on its own or waits to be asked. */
  knoxiqAutomatedTrigger: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/knoxiq_automated_trigger` as const,

  /** The severities a profile overrides a vulnerability to, for every future scan. */
  vulnerabilityPreferences: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/vulnerability_preferences` as const,

  /** One vulnerability's overridden severity on a profile. */
  vulnerabilityPreference: (profileId: number | string, vulnerabilityId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/vulnerability_preferences/${encodeURIComponent(vulnerabilityId)}` as const,

  /** The addresses told when a scan of this project finishes. */
  vaNotifEmails: (profileId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/va_notif_emails` as const,

  /** One address told when a scan of this project finishes. */
  vaNotifEmail: (profileId: number | string, emailId: number | string) =>
    `${API_NAMESPACES.v1}/profiles/${encodeURIComponent(profileId)}/va_notif_emails/${encodeURIComponent(emailId)}` as const,
};
