/** Whether a project's dynamic scans are started on a schedule. */
export interface ApiDsAutomationPreference {
  dynamic_scan_automation_enabled: boolean;
}

/** Whether a scheduled scan may start at any hour or only inside a window. */
export type ApiScanWindowType = 'anytime' | 'specific_time';

/**
 * The hours a scheduled scan may start in.
 *
 * The times are `HH:MM` and the timezone an IANA name. All three are empty
 * while the window is `anytime`, and the server refuses a `specific_time`
 * window that leaves any of them unset.
 */
export interface ApiScanWindowPreference {
  scan_window_type: ApiScanWindowType;
  scan_window_start_at: string | null;
  scan_window_end_before: string | null;
  scan_window_timezone: string;
}

/** Which device a scheduled scan asks for. */
export interface ApiDsAutomatedDevicePreference {
  ds_automated_device_selection: number;
  ds_automated_device_selection_display: string;
  ds_automated_device_type: number;
  ds_automated_platform_version_min: string;
  ds_automated_platform_version_max: string;
  ds_automated_device_identifier: string;
  ds_automated_use_reserved_device: boolean | null;
}

/** One device a scheduled scan of this project could run on. */
export interface ApiAvailableAutomatedDevice {
  id: number;
  platform_version: string;
  device_type: number;
}

/** One first-generation scenario, which holds the parameters a scan is given. */
export interface ApiScanParameterGroup {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  is_default: boolean;
  created_on: string;
  updated_on: string;
}

/** The name, description and state sent when a first-generation scenario is saved. */
export interface ApiScanParameterGroupRequest {
  name: string;
  description: string;
  is_active?: boolean;
}

/** One parameter a first-generation scenario hands a scan. */
export interface ApiScanParameter {
  id: number;
  name: string;
  value: string;
  is_secure: boolean;
  created_on: string;
  updated_on: string;
}

/** The name, value and masking sent when a parameter is saved. */
export interface ApiScanParameterRequest {
  name: string;
  value: string;
  is_secure?: boolean;
}

/** Which kind of scenario this is: the login one, or any other. */
export const SCENARIO_TYPES = { LOGIN: 0, OTHER: 1 } as const;

/** One second-generation scenario, which holds the steps a scan replays. */
export interface ApiScenario {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  is_deleted: boolean;
  type: number;
  created_on: string;
  updated_on: string;
}

/** The name, description and state sent when a second-generation scenario is saved. */
export interface ApiScenarioRequest {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

/** What a scheduled scan does at one step of a second-generation scenario. */
export const SCENARIO_STEP_ACTIONS = {
  TAP: 0,
  LONG_PRESS: 1,
  ENTER_TEXT: 2,
  SELECT: 3,
  CHECK: 4,
  SWIPE: 5,
  DRAG: 6,
  WAIT: 7,
  FETCH_OTP: 8,
} as const;

/** Where a one-time code is read from. */
export type ApiOtpSource = 'app' | 'authenticator_key';

/** Per-action extras; only Fetch OTP uses it. */
export interface ApiScenarioStepMetadata {
  source?: ApiOtpSource;
  note?: string;
  [key: string]: unknown;
}

/** One person a login scenario is replayed as. */
export interface ApiScenarioRole {
  id: number;
  name: string;
}

/** One step a scheduled scan replays. */
export interface ApiScenarioStep {
  id: number;
  role: number | null;
  order: number;
  action: number;
  identifier: string;
  value: string;
  is_secure: boolean;
  metadata: ApiScenarioStepMetadata;
}

/** One second-generation scenario, with the roles and steps it holds. */
export interface ApiScenarioDetail extends ApiScenario {
  roles: ApiScenarioRole[];
  steps: ApiScenarioStep[];
}

/** One step as it is sent, without an id while it is new. */
export interface ApiScenarioStepRequest {
  id?: number;
  role?: number | null;
  order: number;
  action: number;
  identifier: string;
  value: string;
  is_secure: boolean;
  metadata: ApiScenarioStepMetadata;
}
