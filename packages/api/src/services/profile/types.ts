/**
 * The proxy a project's dynamic scans are routed through.
 *
 * @interface ApiProxySettings
 * @property {number} id - The record's id, which is the profile's own id.
 * @property {boolean} enabled - Whether scans are routed through it.
 * @property {string} host - The host, empty where none is set.
 * @property {string} port - The port, as the server returns it.
 */
export interface ApiProxySettings {
  id: number;
  enabled: boolean;
  host: string;
  port: string;
}

/**
 * What a proxy is saved with.
 *
 * @interface ApiProxySettingsRequest
 * @property {string} host - The host to route through.
 * @property {string} port - The port to route through.
 * @property {boolean} enabled - Whether to route scans through it.
 */
export interface ApiProxySettingsRequest {
  host: string;
  port: string;
  enabled: boolean;
}

/**
 * The options a profile's API capture runs under.
 *
 * @interface ApiScanOptions
 * @property {string[]} ds_api_capture_filters - The hosts whose traffic is captured, empty where every host is.
 */
export interface ApiScanOptions {
  ds_api_capture_filters: string[];
}

/**
 * Whether an API scan follows a dynamic scan on its own.
 *
 * @interface ApiScanAutomationPreference
 * @property {boolean} api_scan_automation_enabled - Whether it does.
 */
export interface ApiScanAutomationPreference {
  api_scan_automation_enabled: boolean;
}

/**
 * One regulation's place in a report, and where that answer came from.
 *
 * @interface ApiInheritedPreference
 * @property {boolean} value - Whether the regulation is shown.
 * @property {boolean} is_inherited - Whether the answer comes from the organization rather than this profile.
 */
export interface ApiInheritedPreference {
  value: boolean;
  is_inherited: boolean;
}

/** The regulations a report can be built against. */
export type ApiRegulatoryPreference =
  'pcidss' | 'hipaa' | 'gdpr' | 'nist' | 'sama' | 'dora' | 'eucra' | 'popia';

/**
 * What a profile's reports cover.
 *
 * @interface ApiProfileReportPreference
 * @property {boolean} show_static_scan - Whether static findings are in the report.
 * @property {boolean} show_dynamic_scan - Whether dynamic findings are in the report.
 * @property {boolean} show_api_scan - Whether API findings are in the report.
 * @property {boolean} show_manual_scan - Whether manual findings are in the report.
 * @property {boolean} show_needs_review_analyses - Whether findings KnoxIQ wants reviewed are in the report.
 */
export interface ApiProfileReportPreference extends Record<
  `show_${ApiRegulatoryPreference}`,
  ApiInheritedPreference
> {
  show_static_scan: boolean;
  show_dynamic_scan: boolean;
  show_api_scan: boolean;
  show_manual_scan: boolean;
  show_needs_review_analyses: boolean;
}

/** The scan types a report covers, which are saved as a set rather than one at a time. */
export type ApiReportScanPreference = Pick<
  ApiProfileReportPreference,
  'show_dynamic_scan' | 'show_api_scan' | 'show_manual_scan' | 'show_needs_review_analyses'
>;

/**
 * A project's profile, which carries its analysis settings.
 *
 * @interface ApiProfile
 * @property {number} id - The profile's id, which a project names as its active one.
 * @property {boolean} show_unknown_analysis - Whether findings that were never tested are counted.
 * @property {boolean} knoxiq_automated_trigger - Whether KnoxIQ reviews findings without being asked.
 * @property {ApiProfileReportPreference} report_preference - What the project's reports cover.
 */
export interface ApiProfile {
  id: number;
  show_unknown_analysis: boolean;
  knoxiq_automated_trigger: boolean;
  report_preference: ApiProfileReportPreference;
}

/**
 * The severity a profile overrides one vulnerability to, for every future scan.
 *
 * @interface ApiVulnerabilityPreference
 * @property {number} id - The vulnerability the override is against.
 * @property {number | null} risk - The severity findings are reported at, null where nothing is overridden.
 * @property {string | null} comment - Why the severity was overridden.
 * @property {string | null} updated_by - Who last changed it.
 * @property {string | null} updated_date - When it was last changed.
 */
export interface ApiVulnerabilityPreference {
  id: number;
  risk: number | null;
  comment: string | null;
  updated_by: string | null;
  updated_date: string | null;
}

/**
 * What an overridden severity is saved with. Both fields null clears the override.
 *
 * @interface ApiVulnerabilityPreferenceRequest
 * @property {number | null} risk - The severity to report findings at, null to clear the override.
 * @property {string | null} comment - Why it is overridden, null to clear the override.
 */
export interface ApiVulnerabilityPreferenceRequest {
  risk: number | null;
  comment: string | null;
}

/**
 * One address told when a scan of the project finishes.
 *
 * @interface ApiVaNotifEmail
 * @property {number} id - The record's id.
 * @property {string} email - The address.
 */
export interface ApiVaNotifEmail {
  id: number;
  email: string;
}
