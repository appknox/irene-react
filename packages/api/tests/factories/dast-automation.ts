import { faker } from '@faker-js/faker';

import {
  SCENARIO_STEP_ACTIONS,
  SCENARIO_TYPES,
  type ApiAvailableAutomatedDevice,
  type ApiDsAutomatedDevicePreference,
  type ApiDsAutomationPreference,
  type ApiScanParameter,
  type ApiScanParameterGroup,
  type ApiScanWindowPreference,
  type ApiScenario,
  type ApiScenarioDetail,
  type ApiScenarioRole,
  type ApiScenarioStep,
} from '@irene/api/services/dast-automation/types';

/**
 * Builds whether a project's dynamic scans run on a schedule.
 *
 * @param overrides - Fields to pin.
 * @returns The preference.
 */
export function buildAutomationPreference(
  overrides: Partial<ApiDsAutomationPreference> = {}
): ApiDsAutomationPreference {
  return { dynamic_scan_automation_enabled: faker.datatype.boolean(), ...overrides };
}

/**
 * Builds the hours a scheduled scan may start in.
 *
 * Defaults to `anytime`, which is a window with no times set, because that is
 * what a project that never chose one holds.
 *
 * @param overrides - Fields to pin.
 * @returns The window.
 */
export function buildScanWindowPreference(
  overrides: Partial<ApiScanWindowPreference> = {}
): ApiScanWindowPreference {
  return {
    scan_window_type: 'anytime',
    scan_window_start_at: null,
    scan_window_end_before: null,
    scan_window_timezone: '',
    ...overrides,
  };
}

/**
 * Builds which device a scheduled scan asks for.
 *
 * @param overrides - Fields to pin.
 * @returns The preference.
 */
export function buildDevicePreference(
  overrides: Partial<ApiDsAutomatedDevicePreference> = {}
): ApiDsAutomatedDevicePreference {
  return {
    ds_automated_device_selection: 0,
    ds_automated_device_selection_display: 'Any Available Device',
    ds_automated_device_type: 0,
    ds_automated_platform_version_min: '',
    ds_automated_platform_version_max: '',
    ds_automated_device_identifier: '',
    ds_automated_use_reserved_device: null,
    ...overrides,
  };
}

/**
 * Builds one device a scheduled scan could run on.
 *
 * @param overrides - Fields to pin.
 * @returns The device.
 */
export function buildAvailableDevice(
  overrides: Partial<ApiAvailableAutomatedDevice> = {}
): ApiAvailableAutomatedDevice {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    platform_version: faker.system.semver(),
    device_type: faker.helpers.arrayElement([0, 1, 2]),
    ...overrides,
  };
}

/**
 * Builds one first-generation scenario.
 *
 * @param overrides - Fields to pin.
 * @returns The scenario.
 */
export function buildScanParameterGroup(
  overrides: Partial<ApiScanParameterGroup> = {}
): ApiScanParameterGroup {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    name: faker.word.words(2),
    description: faker.lorem.sentence(),
    is_active: true,
    is_default: false,
    created_on: faker.date.past().toISOString(),
    updated_on: faker.date.recent().toISOString(),
    ...overrides,
  };
}

/**
 * Builds one second-generation scenario.
 *
 * @param overrides - Fields to pin.
 * @returns The scenario.
 */
export function buildScenario(overrides: Partial<ApiScenario> = {}): ApiScenario {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    name: faker.word.words(2),
    description: faker.lorem.sentence(),
    is_active: true,
    is_deleted: false,
    type: SCENARIO_TYPES.OTHER,
    created_on: faker.date.past().toISOString(),
    updated_on: faker.date.recent().toISOString(),
    ...overrides,
  };
}

/**
 * Builds one parameter of a first-generation scenario.
 *
 * @param overrides - Fields to pin.
 * @returns The parameter.
 */
export function buildScanParameter(overrides: Partial<ApiScanParameter> = {}): ApiScanParameter {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    name: faker.word.noun(),
    value: faker.word.sample(),
    is_secure: false,
    created_on: faker.date.past().toISOString(),
    updated_on: faker.date.recent().toISOString(),
    ...overrides,
  };
}

/**
 * Builds one role of a login scenario.
 *
 * @param overrides - Fields to pin.
 * @returns The role.
 */
export function buildScenarioRole(overrides: Partial<ApiScenarioRole> = {}): ApiScenarioRole {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    name: faker.person.jobTitle(),
    ...overrides,
  };
}

/**
 * Builds one step of a second-generation scenario.
 *
 * Defaults to a tap, which is the action a new step starts as.
 *
 * @param overrides - Fields to pin.
 * @returns The step.
 */
export function buildScenarioStep(overrides: Partial<ApiScenarioStep> = {}): ApiScenarioStep {
  return {
    id: faker.number.int({ min: 1, max: 9999 }),
    role: null,
    order: 1,
    action: SCENARIO_STEP_ACTIONS.TAP,
    identifier: faker.word.noun(),
    value: '1',
    is_secure: false,
    metadata: {},
    ...overrides,
  };
}

/**
 * Builds one second-generation scenario with its roles and steps.
 *
 * @param overrides - Fields to pin.
 * @returns The scenario, whole.
 */
export function buildScenarioDetail(overrides: Partial<ApiScenarioDetail> = {}): ApiScenarioDetail {
  return { ...buildScenario(), roles: [], steps: [], ...overrides };
}
