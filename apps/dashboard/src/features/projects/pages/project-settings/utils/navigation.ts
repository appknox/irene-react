/** Where the settings screen is drawn, under the host's own project route. */
export const PROJECT_SETTINGS_BASE = '/dashboard/project';

/** The tabs the settings screen holds, named as the host names its routes. */
export const PROJECT_SETTINGS_TABS = [
  'general',
  'analysis',
  'integrations',
  'dast-automation',
] as const;

/** One of the settings tabs. */
export type ProjectSettingsTab = (typeof PROJECT_SETTINGS_TABS)[number];

/*
  The host's name for each tab's route, which is how a step of the breadcrumb
  trail is recognised. Both apps read and write one trail, so a tab this screen
  opens has to be recorded under the name irene would have used.
*/
export const HOST_ROUTE_BY_TAB: Record<ProjectSettingsTab, string> = {
  general: 'authenticated.dashboard.project.settings.index',
  analysis: 'authenticated.dashboard.project.settings.analysis',
  integrations: 'authenticated.dashboard.project.settings.integrations',
  'dast-automation': 'authenticated.dashboard.project.settings.dast-automation',
};

/** Where the project listing sits, which every settings tab hangs off. */
export const ALL_PROJECTS_ROUTE = 'authenticated.dashboard.projects';

/** The address of that listing, for a link to it and for a mount that names no project. */
export const ALL_PROJECTS_PATH = '/dashboard/projects';

/** The part of the product the trail groups these pages under. */
export const PROJECT_ROUTE_GROUP = 'project/files';

/** The host's scan details page, which a trail into these settings can come through. */
export const SCAN_DETAILS_ROUTE = 'authenticated.dashboard.file';

/** The host's list of a project's uploads, which a trail can also come through. */
export const PROJECT_FILES_ROUTE = 'authenticated.dashboard.project.files';

/**
 * Builds the address of a project's uploads.
 *
 * @param projectId - The project whose uploads are listed.
 * @returns The address, as the browser would show it.
 */
export const projectFilesPath = (projectId: string) =>
  `${PROJECT_SETTINGS_BASE}/${projectId}/files`;

/**
 * Builds the address of the host's scan details page.
 *
 * @param fileId - The scan the page is of.
 * @returns The address, as the browser would show it.
 */
export const scanDetailsPath = (fileId: string) => `/dashboard/file/${fileId}`;

/**
 * Builds the address of one settings tab.
 *
 * The general tab is the settings route itself rather than a segment under it,
 * which is how the host addresses it.
 *
 * @param projectId - The project whose settings to open.
 * @param tab - The tab to open.
 * @returns The address, as the host spells it.
 */
export function projectSettingsPath(projectId: number | string, tab: ProjectSettingsTab) {
  const settings = `${PROJECT_SETTINGS_BASE}/${projectId}/settings`;

  return tab === 'general' ? settings : `${settings}/${tab}`;
}

/**
 * Reads which tab an address names.
 *
 * @param pathname - The address the screen was opened at.
 * @returns The tab it names, and `general` for the settings route itself.
 */
export function getProjectSettingsTab(pathname: string): ProjectSettingsTab {
  const lastSegment = pathname.replace(/\/$/, '').split('/').pop() ?? '';
  const namedTab = PROJECT_SETTINGS_TABS.find((tab) => tab === lastSegment);

  return namedTab ?? 'general';
}

/*
  Which tabs each tab counts as beside it, as irene's controllers declare it.

  The lists are not each other's mirror: general, analysis and dast-automation
  name one another, and integrations names all three. They are carried across as
  written rather than tidied, and `getSiblingRoutes` closes the asymmetry.
*/
const SIBLING_TABS: Record<ProjectSettingsTab, readonly ProjectSettingsTab[]> = {
  general: ['analysis', 'dast-automation'],
  analysis: ['general', 'dast-automation'],
  integrations: ['general', 'dast-automation', 'analysis'],
  'dast-automation': ['general', 'analysis'],
};

/**
 * Names the tabs beside one tab.
 *
 * The trail treats them as siblings, so moving between them takes the step's
 * place rather than adding one, which is what keeps Back leaving the screen
 * instead of replaying every tab.
 *
 * A tab counts another as beside it when either names the other. The host reads
 * both controllers to decide that, but the trail can only read back a step
 * registered through `registerCrumbDeclaration`, and a tab declares itself on its route
 * instead. Without closing the lists here, moving off integrations adds a step
 * rather than taking its place, and moving back on replaces that step with a
 * second integrations, so the trail grows one copy per visit.
 *
 * @param tab - The open tab.
 * @returns The host's route names for the tabs beside it.
 */
export function getSiblingRoutes(tab: ProjectSettingsTab) {
  const besideTabs = PROJECT_SETTINGS_TABS.filter(
    (other) =>
      other !== tab && (SIBLING_TABS[tab].includes(other) || SIBLING_TABS[other].includes(tab))
  );

  return besideTabs.map((other) => HOST_ROUTE_BY_TAB[other]);
}

/*
  The tabs this app draws. The rest are still the host's own routes, so the
  strip links to them and hands the move back rather than routing to a page
  that does not exist here.
*/
export const DRAWN_PROJECT_SETTINGS_TABS = [
  'general',
  'analysis',
  'integrations',
  'dast-automation',
] as const satisfies readonly ProjectSettingsTab[];

/** Where the host lists an organization's teams, which a team's name links to. */
const ORGANIZATION_TEAMS = '/dashboard/organization/teams';

/**
 * Builds the address of the organization's team list, narrowed to one team.
 *
 * @param teamName - The team to narrow the list to.
 * @returns The address, as the host spells it.
 */
export function organizationTeamsPath(teamName: string) {
  return `${ORGANIZATION_TEAMS}?team_query=${encodeURIComponent(teamName)}`;
}

/** Where the host lets an organization connect the services a project reports to. */
export const ORGANIZATION_INTEGRATIONS_PATH = '/dashboard/organization/settings/integrations';

/** The host's names for the two routes one DAST scenario is opened at. */
export const DAST_SCENARIO_ROUTES = {
  v1: 'authenticated.dashboard.project.settings.dast-automation-scenario',
  v2: 'authenticated.dashboard.project.settings.dast-automation-scenario-v2',
};

/**
 * Builds the address of one DAST scenario.
 *
 * The two generations are separate routes rather than one route told which
 * generation to draw, which is how the host addresses them.
 *
 * @param projectId - The project the scenario belongs to.
 * @param scenarioId - The scenario to open.
 * @param generation - Which generation of scenario it is.
 * @returns The address, as the host spells it.
 */
export function dastScenarioPath(
  projectId: number | string,
  scenarioId: number | string,
  generation: 'v1' | 'v2'
) {
  const segment = generation === 'v2' ? 'dast-automation-scenario-v2' : 'dast-automation-scenario';

  return `${PROJECT_SETTINGS_BASE}/${projectId}/settings/${segment}/${scenarioId}`;
}
