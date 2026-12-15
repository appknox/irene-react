/**
 * One app in the privacy list. Field names are the API's.
 *
 * `project` and `latest_file` are ids rather than objects: the list endpoint
 * names them and the app reads the records themselves from their own endpoints.
 */
export interface ApiPrivacyProject {
  id: number;
  project: number;
  latest_file: number;
  latest_file_privacy_analysis_status: number;
  last_scanned_on: string;
  highlight: boolean;
  pii_highlight: boolean;
  geo_highlight: boolean;
}

/** What the privacy list endpoint accepts. `package_name` filters by the app's package. */
export interface ApiPrivacyProjectListRequest {
  limit: number;
  offset: number;
  package_name?: string;
  platform?: number;
}

/** What the list endpoint is told about a row the reader has now seen. */
export interface ApiPrivacyProjectUpdateRequest {
  pii_highlight?: boolean;
  geo_highlight?: boolean;
  highlight?: boolean;
}

/** One app's privacy report and how far the PDF for it has got. */
export interface ApiPrivacyReport {
  id: number;
  file: number;
  privacy_project: number;
  language: 'en' | 'ja';
  pdf_progress: number;
  pdf_status: number;
  report_password: string;
  generated_on: string | null;
  refresh_available: boolean;
  privacy_analysis_status: number;
}

/** Where a built report PDF is downloaded from. */
export interface ApiPrivacyReportDownload {
  url: string;
}

/** One switch in the privacy settings, named by the parameter the scan reads. */
export interface ApiPrivacySetting {
  value: boolean;
  settings_parameter: string;
}

/** What the organization counts as personally identifiable information. */
export interface ApiPrivacyPiiSettings {
  id: number;
  mask_pii: boolean;
  custom_regex: string[];
  version: number;
  pii_settings: ApiPrivacySetting[];
}

/** Which server locations the organization treats as a concern. */
export interface ApiPrivacyGeoSettings {
  id: number;
  custom_countries: string[];
  version: number;
  geo_settings: ApiPrivacySetting[];
}

/**
 * A change to the privacy settings.
 *
 * Each switch is sent under its own `settings_parameter`, so the payload carries
 * whichever parameters changed alongside the named fields.
 */
export type ApiPrivacySettingsUpdateRequest = Record<string, boolean | string[] | undefined> & {
  mask_pii?: boolean;
  pii_custom_regex?: string[];
  geo_custom_countries?: string[];
};

/** What the server answers when a settings change or a report build is accepted. */
export interface ApiPrivacySuccess {
  success: boolean;
}

/**
 * Whether one of the privacy scans has run for a file, and under which id its findings sit.
 *
 * The same shape answers for trackers, permissions, personal data and server
 * locations: the server runs each as its own request and names the findings by it.
 */
export interface ApiPrivacyScanRequest {
  id: number;
  status: number;
  created_at: string;
  updated_at: string;
}

/** A tracker scan, which also reports why it failed. */
export interface ApiTrackerRequest extends ApiPrivacyScanRequest {
  error_code: number;
  error_message: string;
  privacy_service_request_id: string;
}

/** A permission scan, which also reports why it failed. */
export type ApiPermissionRequest = ApiTrackerRequest;

/**
 * A PII or server-location scan.
 *
 * `settings_outdated` says the organization changed what it looks for after
 * this scan ran, so the findings no longer answer the current settings.
 */
export interface ApiPrivacySettingsScanRequest extends ApiPrivacyScanRequest {
  settings_outdated: boolean;
}

/** Where in an app a tracker was recognised. */
export interface ApiTrackerFindings {
  code_signature: string[];
  network_signature: string[];
}

/** One tracker found in an app. */
export interface ApiTracker {
  id: number;
  name: string;
  findings: ApiTrackerFindings;
  categories: string[];
  created_at: string;
  updated_at: string;
}

/** One permission an app asks for that can reach personal data. */
export interface ApiDangerousPermission {
  id: number;
  permission_name: string;
  category: string;
  created_at: string;
  updated_at: string;
}

/** Where one piece of personal data was found, and what it read. */
export interface ApiPiiMetaData {
  value: string;
  source: 'BINARY' | 'API';
  url: string;
  text_source: string;
}

/** One category of personal data an app handles, and every instance of it found. */
export interface ApiPii {
  id: number;
  sources: string;
  type: string;
  pii_data: ApiPiiMetaData[];
  highlight: boolean;
}

/** One host an app talks to, and where in the app it was found. */
export interface ApiGeoHostUrl {
  ip: string;
  cidr: string;
  domain: string;
  source: string;
  source_location: string[];
}

/**
 * One country an app sends data to, and the hosts it reaches there.
 *
 * The server names two of these fields in camel case and the rest in snake
 * case, and the country code stands in for an id: there is none.
 */
export interface ApiGeoLocation {
  is_high_risk_region: boolean;
  high_risk_reason: string;
  countryCode: string;
  country_name: string;
  hostUrls: ApiGeoHostUrl[];
}

/** What a paginated findings list accepts. */
export interface ApiPrivacyFindingsListRequest {
  limit: number;
  offset: number;
}
