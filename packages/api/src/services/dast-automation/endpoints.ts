import { API_NAMESPACES } from '@irene/api/namespaces';

/** Where everything stored against one project's active profile hangs off. */
const profilePath = (profileId: number | string) =>
  `${API_NAMESPACES.v2}/profiles/${encodeURIComponent(profileId)}` as const;

/** Where everything stored against one project hangs off. */
const projectPath = (projectId: number | string) =>
  `${API_NAMESPACES.v2}/projects/${encodeURIComponent(projectId)}` as const;

/** Where one first-generation scenario hangs off, which the server holds outside its project. */
const scanParameterGroupPath = (groupId: number | string) =>
  `${API_NAMESPACES.v2}/scan_parameter_groups/${encodeURIComponent(groupId)}` as const;

/** Where one second-generation scenario hangs off, which the server holds under its project. */
const scenarioPath = (projectId: number | string, scenarioId: number | string) =>
  `${projectPath(projectId)}/scenarios/${encodeURIComponent(scenarioId)}` as const;

/** Paths for a project's scheduled dynamic scans and the scenarios they run. */
export const DastAutomationEndpoints = {
  /** Whether a project's dynamic scans are started on a schedule. */
  automationPreference: (profileId: number | string) =>
    `${profilePath(profileId)}/automation_preference` as const,

  /** The hours of the day a scheduled scan is allowed to start in. */
  scanWindowPreference: (profileId: number | string) =>
    `${profilePath(profileId)}/ds_automated_scan_window_preference` as const,

  /** Which device a scheduled scan asks for. */
  devicePreference: (profileId: number | string) =>
    `${profilePath(profileId)}/ds_automated_device_preference` as const,

  /** The devices a scheduled scan of this project could run on. */
  availableDevices: (projectId: number | string) =>
    `${projectPath(projectId)}/available_automated_devices` as const,

  /** The first-generation scenarios, which hold scan parameters. */
  scanParameterGroups: (projectId: number | string) =>
    `${projectPath(projectId)}/scan_parameter_groups` as const,

  /** One first-generation scenario. */
  scanParameterGroup: (projectId: number | string, groupId: number | string) =>
    `${projectPath(projectId)}/scan_parameter_groups/${encodeURIComponent(groupId)}` as const,

  /** One first-generation scenario, read without naming its project. */
  scanParameterGroupById: (groupId: number | string) => scanParameterGroupPath(groupId),

  /** The parameters one first-generation scenario holds. */
  scanParameters: (groupId: number | string) =>
    `${scanParameterGroupPath(groupId)}/scan_parameters` as const,

  /** One parameter of a first-generation scenario. */
  scanParameter: (groupId: number | string, parameterId: number | string) =>
    `${scanParameterGroupPath(groupId)}/scan_parameters/${encodeURIComponent(parameterId)}` as const,

  /** The second-generation scenarios, which hold recorded steps. */
  scenarios: (projectId: number | string) => `${projectPath(projectId)}/scenarios` as const,

  /** One second-generation scenario. */
  scenario: (projectId: number | string, scenarioId: number | string) =>
    scenarioPath(projectId, scenarioId),

  /** One second-generation scenario's roles. */
  scenarioRoles: (projectId: number | string, scenarioId: number | string) =>
    `${scenarioPath(projectId, scenarioId)}/role` as const,

  /** Where several roles are added at once. */
  scenarioRolesBulkCreate: (projectId: number | string, scenarioId: number | string) =>
    `${scenarioPath(projectId, scenarioId)}/role/bulk_create` as const,

  /** One role of a second-generation scenario. */
  scenarioRole: (
    projectId: number | string,
    scenarioId: number | string,
    roleId: number | string
  ) => `${scenarioPath(projectId, scenarioId)}/roles/${encodeURIComponent(roleId)}` as const,

  /** Where one role's steps are written, all of them at once. */
  scenarioRoleSteps: (
    projectId: number | string,
    scenarioId: number | string,
    roleId: number | string
  ) =>
    `${scenarioPath(projectId, scenarioId)}/role/${encodeURIComponent(roleId)}/steps/bulk_update` as const,

  /** Where a scenario's own steps are written, all of them at once. */
  scenarioSteps: (projectId: number | string, scenarioId: number | string) =>
    `${scenarioPath(projectId, scenarioId)}/steps/bulk_update` as const,

  /** One step of a second-generation scenario. */
  scenarioStep: (
    projectId: number | string,
    scenarioId: number | string,
    stepId: number | string
  ) => `${scenarioPath(projectId, scenarioId)}/steps/${encodeURIComponent(stepId)}` as const,

  /** Where an organization without the feature asks to be sold it. */
  automatedDastFeatureRequest: () => `${API_NAMESPACES.v2}/feature_request/automated_dast` as const,
};
