import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiListResponse } from '@irene/api/utils/pagination';

import type {
  ApiAvailableAutomatedDevice,
  ApiDsAutomatedDevicePreference,
  ApiDsAutomationPreference,
  ApiScanParameter,
  ApiScanParameterGroup,
  ApiScanParameterGroupRequest,
  ApiScanParameterRequest,
  ApiScanWindowPreference,
  ApiScenario,
  ApiScenarioDetail,
  ApiScenarioRequest,
  ApiScenarioRole,
  ApiScenarioStep,
  ApiScenarioStepRequest,
} from '@irene/api/services/dast-automation';

import { DastAutomationEndpoints } from './endpoints';

const _timeout = () => ({ signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS) });

/** Talks to a project's scheduled dynamic scans and the scenarios they run. */
export default class DastAutomationService {
  /**
   * Fetches whether a project's dynamic scans are started on a schedule.
   *
   * @param profileId - The project's active profile.
   * @returns Whether scheduling is on.
   */
  public static readonly getAutomationPreference = (profileId: number | string) =>
    apiRequest.get<ApiDsAutomationPreference>(
      DastAutomationEndpoints.automationPreference(profileId),
      _timeout()
    );

  /**
   * Turns scheduled dynamic scans on or off.
   *
   * @param profileId - The project's active profile.
   * @param enabled - Whether scheduling is on.
   * @returns The saved preference.
   */
  public static readonly updateAutomationPreference = (
    profileId: number | string,
    enabled: boolean
  ) =>
    apiRequest.put<ApiDsAutomationPreference>(
      DastAutomationEndpoints.automationPreference(profileId),
      { dynamic_scan_automation_enabled: enabled },
      _timeout()
    );

  /**
   * Fetches the hours a scheduled scan may start in.
   *
   * @param profileId - The project's active profile.
   * @returns The window, with empty times while it is `anytime`.
   */
  public static readonly getScanWindowPreference = (profileId: number | string) =>
    apiRequest.get<ApiScanWindowPreference>(
      DastAutomationEndpoints.scanWindowPreference(profileId),
      _timeout()
    );

  /**
   * Saves the hours a scheduled scan may start in.
   *
   * @param profileId - The project's active profile.
   * @param preference - The window, whole, because the server replaces it rather than merging.
   * @returns The saved window.
   */
  public static readonly updateScanWindowPreference = (
    profileId: number | string,
    preference: ApiScanWindowPreference
  ) =>
    apiRequest.put<ApiScanWindowPreference>(
      DastAutomationEndpoints.scanWindowPreference(profileId),
      preference,
      _timeout()
    );

  /**
   * Fetches which device a scheduled scan asks for.
   *
   * @param profileId - The project's active profile.
   * @returns The device preference.
   */
  public static readonly getDevicePreference = (profileId: number | string) =>
    apiRequest.get<ApiDsAutomatedDevicePreference>(
      DastAutomationEndpoints.devicePreference(profileId),
      _timeout()
    );

  /**
   * Saves which device a scheduled scan asks for.
   *
   * @param profileId - The project's active profile.
   * @param preference - The device preference, whole.
   * @returns The saved preference.
   */
  public static readonly updateDevicePreference = (
    profileId: number | string,
    preference: ApiDsAutomatedDevicePreference
  ) =>
    apiRequest.put<ApiDsAutomatedDevicePreference>(
      DastAutomationEndpoints.devicePreference(profileId),
      preference,
      _timeout()
    );

  /**
   * Fetches the devices a scheduled scan of this project could run on.
   *
   * @param projectId - The project to read.
   * @returns The devices, which are what the minimum OS version is chosen from.
   */
  public static readonly getAvailableDevices = async (projectId: number | string) => {
    const page = await apiRequest.get<ApiListResponse<ApiAvailableAutomatedDevice>>(
      DastAutomationEndpoints.availableDevices(projectId),
      _timeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches the project's first-generation scenarios.
   *
   * @param projectId - The project to read.
   * @returns The scenarios.
   */
  public static readonly getScanParameterGroups = async (projectId: number | string) => {
    const page = await apiRequest.get<ApiListResponse<ApiScanParameterGroup>>(
      DastAutomationEndpoints.scanParameterGroups(projectId),
      _timeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Adds a first-generation scenario to the project.
   *
   * @param projectId - The project to add to.
   * @param data - The scenario's name, description and state.
   * @returns The added scenario.
   */
  public static readonly createScanParameterGroup = (
    projectId: number | string,
    data: ApiScanParameterGroupRequest
  ) =>
    apiRequest.post<ApiScanParameterGroup>(
      DastAutomationEndpoints.scanParameterGroups(projectId),
      data,
      _timeout()
    );

  /**
   * Saves one first-generation scenario.
   *
   * @param projectId - The project the scenario belongs to.
   * @param groupId - The scenario to save.
   * @param data - The scenario's name, description and state.
   * @returns The saved scenario.
   */
  public static readonly updateScanParameterGroup = (
    projectId: number | string,
    groupId: number | string,
    data: ApiScanParameterGroupRequest
  ) =>
    apiRequest.put<ApiScanParameterGroup>(
      DastAutomationEndpoints.scanParameterGroup(projectId, groupId),
      data,
      _timeout()
    );

  /**
   * Removes one first-generation scenario.
   *
   * @param projectId - The project the scenario belongs to.
   * @param groupId - The scenario to remove.
   */
  public static readonly deleteScanParameterGroup = (
    projectId: number | string,
    groupId: number | string
  ) =>
    apiRequest.delete<void>(
      DastAutomationEndpoints.scanParameterGroup(projectId, groupId),
      _timeout()
    );

  /**
   * Fetches one first-generation scenario.
   *
   * Read without naming the project, which is how the scenario's own address
   * reaches it.
   *
   * @param groupId - The scenario to read.
   * @returns The scenario.
   */
  public static readonly getScanParameterGroup = (groupId: number | string) =>
    apiRequest.get<ApiScanParameterGroup>(
      DastAutomationEndpoints.scanParameterGroupById(groupId),
      _timeout()
    );

  /**
   * Fetches the parameters one first-generation scenario holds.
   *
   * @param groupId - The scenario to read.
   * @returns The parameters.
   */
  public static readonly getScanParameters = async (groupId: number | string) => {
    const page = await apiRequest.get<ApiListResponse<ApiScanParameter>>(
      DastAutomationEndpoints.scanParameters(groupId),
      _timeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Adds one parameter to a first-generation scenario.
   *
   * @param groupId - The scenario to add to.
   * @param data - The parameter's name and value.
   * @returns The added parameter.
   */
  public static readonly createScanParameter = (
    groupId: number | string,
    data: ApiScanParameterRequest
  ) =>
    apiRequest.post<ApiScanParameter>(
      DastAutomationEndpoints.scanParameters(groupId),
      data,
      _timeout()
    );

  /**
   * Saves one parameter of a first-generation scenario.
   *
   * The whole parameter is sent, because the server replaces the record rather
   * than merging the fields named.
   *
   * @param groupId - The scenario the parameter belongs to.
   * @param parameterId - The parameter to save.
   * @param data - The parameter's name, value and masking.
   * @returns The saved parameter.
   */
  public static readonly updateScanParameter = (
    groupId: number | string,
    parameterId: number | string,
    data: ApiScanParameterRequest
  ) =>
    apiRequest.put<ApiScanParameter>(
      DastAutomationEndpoints.scanParameter(groupId, parameterId),
      data,
      _timeout()
    );

  /**
   * Removes one parameter from a first-generation scenario.
   *
   * @param groupId - The scenario the parameter belongs to.
   * @param parameterId - The parameter to remove.
   * @returns Nothing.
   */
  public static readonly deleteScanParameter = (
    groupId: number | string,
    parameterId: number | string
  ) =>
    apiRequest.delete<void>(
      DastAutomationEndpoints.scanParameter(groupId, parameterId),
      _timeout()
    );

  /**
   * Fetches the project's second-generation scenarios.
   *
   * @param projectId - The project to read.
   * @returns The scenarios.
   */
  public static readonly getScenarios = async (projectId: number | string) => {
    const page = await apiRequest.get<ApiListResponse<ApiScenario>>(
      DastAutomationEndpoints.scenarios(projectId),
      _timeout()
    );

    return transformPaginatedResponse(page);
  };

  /**
   * Adds a second-generation scenario to the project.
   *
   * @param projectId - The project to add to.
   * @param data - The scenario's name, description and state.
   * @returns The added scenario.
   */
  public static readonly createScenario = (projectId: number | string, data: ApiScenarioRequest) =>
    apiRequest.post<ApiScenario>(DastAutomationEndpoints.scenarios(projectId), data, _timeout());

  /**
   * Saves one second-generation scenario.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario to save.
   * @param data - The scenario's name, description and state.
   * @returns The saved scenario.
   */
  public static readonly updateScenario = (
    projectId: number | string,
    scenarioId: number | string,
    data: ApiScenarioRequest
  ) =>
    apiRequest.put<ApiScenario>(
      DastAutomationEndpoints.scenario(projectId, scenarioId),
      data,
      _timeout()
    );

  /**
   * Removes one second-generation scenario.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario to remove.
   */
  public static readonly deleteScenario = (
    projectId: number | string,
    scenarioId: number | string
  ) => apiRequest.delete<void>(DastAutomationEndpoints.scenario(projectId, scenarioId), _timeout());

  /**
   * Fetches one second-generation scenario with its roles and steps.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario to read.
   * @returns The scenario, whole.
   */
  public static readonly getScenarioDetail = (
    projectId: number | string,
    scenarioId: number | string
  ) =>
    apiRequest.get<ApiScenarioDetail>(
      DastAutomationEndpoints.scenario(projectId, scenarioId),
      _timeout()
    );

  /**
   * Adds several roles to a login scenario at once.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario to add to.
   * @param names - The names of the roles to add.
   * @returns The added roles, which carry the ids their steps are written under.
   */
  public static readonly bulkCreateScenarioRoles = (
    projectId: number | string,
    scenarioId: number | string,
    names: string[]
  ) =>
    apiRequest.post<ApiScenarioRole[]>(
      DastAutomationEndpoints.scenarioRolesBulkCreate(projectId, scenarioId),
      { roles: names.map((name) => ({ name })) },
      _timeout()
    );

  /**
   * Renames one role of a login scenario.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario the role belongs to.
   * @param roleId - The role to rename.
   * @param name - The new name.
   * @returns The saved role.
   */
  public static readonly updateScenarioRole = (
    projectId: number | string,
    scenarioId: number | string,
    roleId: number | string,
    name: string
  ) =>
    apiRequest.put<ApiScenarioRole>(
      DastAutomationEndpoints.scenarioRole(projectId, scenarioId, roleId),
      { name },
      _timeout()
    );

  /**
   * Removes one role of a login scenario, and the steps beneath it.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario the role belongs to.
   * @param roleId - The role to remove.
   * @returns Nothing.
   */
  public static readonly deleteScenarioRole = (
    projectId: number | string,
    scenarioId: number | string,
    roleId: number | string
  ) =>
    apiRequest.delete<void>(
      DastAutomationEndpoints.scenarioRole(projectId, scenarioId, roleId),
      _timeout()
    );

  /**
   * Writes one role's steps, all of them at once.
   *
   * The list sent replaces what the role held, so a step left out of it is
   * removed.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario the role belongs to.
   * @param roleId - The role whose steps these are.
   * @param steps - The steps, in the order they are replayed.
   * @returns The scenario, whole.
   */
  public static readonly bulkUpdateRoleSteps = (
    projectId: number | string,
    scenarioId: number | string,
    roleId: number | string,
    steps: ApiScenarioStepRequest[]
  ) =>
    apiRequest.put<ApiScenarioDetail>(
      DastAutomationEndpoints.scenarioRoleSteps(projectId, scenarioId, roleId),
      { steps },
      _timeout()
    );

  /**
   * Writes a scenario's own steps, all of them at once.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario whose steps these are.
   * @param steps - The steps, in the order they are replayed.
   * @returns The scenario, whole.
   */
  public static readonly bulkUpdateScenarioSteps = (
    projectId: number | string,
    scenarioId: number | string,
    steps: ApiScenarioStepRequest[]
  ) =>
    apiRequest.put<ApiScenarioDetail>(
      DastAutomationEndpoints.scenarioSteps(projectId, scenarioId),
      { steps },
      _timeout()
    );

  /**
   * Masks one saved step's value.
   *
   * Masking cannot be undone, which is why it is a write of its own rather than
   * part of the step list.
   *
   * @param projectId - The project the scenario belongs to.
   * @param scenarioId - The scenario the step belongs to.
   * @param stepId - The step to mask.
   * @returns The saved step.
   */
  public static readonly maskScenarioStep = (
    projectId: number | string,
    scenarioId: number | string,
    stepId: number | string
  ) =>
    apiRequest.patch<ApiScenarioStep>(
      DastAutomationEndpoints.scenarioStep(projectId, scenarioId, stepId),
      { is_secure: true },
      _timeout()
    );

  /**
   * Asks to be sold scheduled dynamic scans.
   *
   * @returns Nothing; the request itself is the message.
   */
  public static readonly requestAutomatedDast = () =>
    apiRequest.post<void>(DastAutomationEndpoints.automatedDastFeatureRequest(), {}, _timeout());
}
