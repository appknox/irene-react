import { queryOptions } from '@tanstack/react-query';
import { DastAutomationService } from '@irene/api/services/dast-automation';

/**
 * The cache keys for everything one project's DAST automation tab reads.
 *
 * Every id is held as a string, because the same record is named by a number
 * from a response and by a string from the address, and a key built from one
 * does not match a key built from the other.
 */
export const dastAutomationKeys = {
  all: () => ['dast-automation'] as const,

  automationPreference: (profileId: number | string) =>
    [...dastAutomationKeys.all(), 'automation-preference', String(profileId)] as const,

  scanWindow: (profileId: number | string) =>
    [...dastAutomationKeys.all(), 'scan-window', String(profileId)] as const,

  devicePreference: (profileId: number | string) =>
    [...dastAutomationKeys.all(), 'device-preference', String(profileId)] as const,

  availableDevices: (projectId: number | string) =>
    [...dastAutomationKeys.all(), 'available-devices', String(projectId)] as const,

  scanParameterGroups: (projectId: number | string) =>
    [...dastAutomationKeys.all(), 'scan-parameter-groups', String(projectId)] as const,

  scanParameterGroup: (groupId: number | string) =>
    [...dastAutomationKeys.all(), 'scan-parameter-group', String(groupId)] as const,

  scanParameters: (groupId: number | string) =>
    [...dastAutomationKeys.all(), 'scan-parameters', String(groupId)] as const,

  scenarioDetail: (projectId: number | string, scenarioId: number | string) =>
    [
      ...dastAutomationKeys.all(),
      'scenario-detail',
      String(projectId),
      String(scenarioId),
    ] as const,

  scenarios: (projectId: number | string) =>
    [...dastAutomationKeys.all(), 'scenarios', String(projectId)] as const,
};

/**
 * Reads one first-generation scenario.
 *
 * @param groupId - The scenario to read.
 */
export const scanParameterGroupOptions = (groupId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.scanParameterGroup(groupId),
    queryFn: () => DastAutomationService.getScanParameterGroup(groupId),
  });

/**
 * Reads the parameters one first-generation scenario holds.
 *
 * @param groupId - The scenario to read.
 */
export const scanParametersOptions = (groupId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.scanParameters(groupId),
    queryFn: () => DastAutomationService.getScanParameters(groupId),
  });

/**
 * Reads whether a project's dynamic scans are started on a schedule.
 *
 * @param profileId - The project's active profile.
 */
export const automationPreferenceOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.automationPreference(profileId),
    queryFn: () => DastAutomationService.getAutomationPreference(profileId),
  });

/**
 * Reads the hours a scheduled scan may start in.
 *
 * @param profileId - The project's active profile.
 * @param enabled - Whether the window is shown at all, which not every account sees.
 */
export const scanWindowOptions = (profileId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: dastAutomationKeys.scanWindow(profileId),
    queryFn: () => DastAutomationService.getScanWindowPreference(profileId),
    enabled,
  });

/**
 * Reads which device a scheduled scan asks for.
 *
 * @param profileId - The project's active profile.
 */
export const devicePreferenceOptions = (profileId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.devicePreference(profileId),
    queryFn: () => DastAutomationService.getDevicePreference(profileId),
  });

/**
 * Reads the devices a scheduled scan of this project could run on.
 *
 * @param projectId - The project to read.
 */
export const availableDevicesOptions = (projectId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.availableDevices(projectId),
    queryFn: () => DastAutomationService.getAvailableDevices(projectId),
  });

/**
 * Reads the project's first-generation scenarios.
 *
 * @param projectId - The project to read.
 * @param enabled - Whether this generation is shown at all.
 */
export const scanParameterGroupsOptions = (projectId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: dastAutomationKeys.scanParameterGroups(projectId),
    queryFn: () => DastAutomationService.getScanParameterGroups(projectId),
    enabled,
  });

/**
 * Reads the project's second-generation scenarios.
 *
 * @param projectId - The project to read.
 * @param enabled - Whether this generation is shown at all.
 */
export const scenariosOptions = (projectId: number | string, enabled: boolean) =>
  queryOptions({
    queryKey: dastAutomationKeys.scenarios(projectId),
    queryFn: () => DastAutomationService.getScenarios(projectId),
    enabled,
  });

/**
 * Reads one second-generation scenario with its roles and steps.
 *
 * @param projectId - The project the scenario belongs to.
 * @param scenarioId - The scenario to read.
 */
export const scenarioDetailOptions = (projectId: number | string, scenarioId: number | string) =>
  queryOptions({
    queryKey: dastAutomationKeys.scenarioDetail(projectId, scenarioId),
    queryFn: () => DastAutomationService.getScenarioDetail(projectId, scenarioId),
  });
