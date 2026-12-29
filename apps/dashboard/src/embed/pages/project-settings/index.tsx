import {
  isSameRouteIgnoringIndex,
  registerCrumbAddressResolver,
  registerCrumbDeclaration,
} from '@irene/ui/ak-route-breadcrumbs/helpers';

import { queryClient } from '@irene/api/query-client';
import { akMT } from '@irene/translations/intl';
import type { ApiProject } from '@irene/api/services/project';

import {
  ALL_PROJECTS_PATH,
  ALL_PROJECTS_ROUTE,
  DAST_SCENARIO_ROUTES,
  dastScenarioPath,
  getSiblingRoutes,
  HOST_ROUTE_BY_TAB,
  PROJECT_FILES_ROUTE,
  PROJECT_ROUTE_GROUP,
  PROJECT_SETTINGS_BASE,
  PROJECT_SETTINGS_TABS,
  projectFilesPath,
  projectSettingsPath,
  SCAN_DETAILS_ROUTE,
  scanDetailsPath,
} from '@/features/projects/pages/project-settings/utils/navigation';

import { createEmbeddedScreen } from '@/embed/pages/create-screen';
import { projectKeys } from '@/features/projects/queries/projects';

import {
  ProjectSettingsAnalysisRoute,
  ProjectSettingsDastAutomationRoute,
  ProjectSettingsDastScenarioRoute,
  ProjectSettingsDastScenarioV2Route,
  ProjectSettingsFallback,
  ProjectSettingsIntegrationsRoute,
  ProjectSettingsRoute,
} from './pages';

/**
 * The listing, as a step of the trail.
 *
 * Registered as well as declared because the host records its own steps by
 * route name alone: without this, a trail the host worked out would show the
 * listing as plain text rather than a link back to it.
 */
const allProjectsCrumb = () => ({
  title: akMT('allProjects'),
  route: ALL_PROJECTS_ROUTE,
  to: ALL_PROJECTS_PATH,
  routeGroup: PROJECT_ROUTE_GROUP,
});

registerCrumbDeclaration(() => [allProjectsCrumb()]);

/*
  Where each step of a trail through these settings is addressed.

  The host records a step as a route name and the ids it is of, which only its
  own router turns into an address. Until the pages around these settings are
  drawn here too, the addresses are written out: the tabs and scenarios this
  screen draws, and the two host pages a trail into the settings comes through.
*/
registerCrumbAddressResolver((route, models) => {
  // The project for every step but the scan details, which is of one scan.
  const [recordId, scenarioId] = models;

  if (recordId === undefined) {
    return undefined;
  }

  if (isSameRouteIgnoringIndex(SCAN_DETAILS_ROUTE, route)) {
    return scanDetailsPath(recordId);
  }

  if (isSameRouteIgnoringIndex(PROJECT_FILES_ROUTE, route)) {
    return projectFilesPath(recordId);
  }

  const tab = PROJECT_SETTINGS_TABS.find((named) =>
    isSameRouteIgnoringIndex(HOST_ROUTE_BY_TAB[named], route)
  );

  if (tab !== undefined) {
    return projectSettingsPath(recordId, tab);
  }

  if (scenarioId === undefined) {
    return undefined;
  }

  if (isSameRouteIgnoringIndex(DAST_SCENARIO_ROUTES.v1, route)) {
    return dastScenarioPath(recordId, scenarioId, 'v1');
  }

  if (isSameRouteIgnoringIndex(DAST_SCENARIO_ROUTES.v2, route)) {
    return dastScenarioPath(recordId, scenarioId, 'v2');
  }

  return undefined;
});

/**
 * The settings screen itself, as a step of the trail.
 *
 * The step above a scenario, which is reached from the DAST automation tab but
 * whose trail names the settings screen.
 */
const settingsCrumb = (projectId: string) => ({
  title: `${akMT('settings')} (${openProject(projectId)?.package_name ?? ''})`,
  route: HOST_ROUTE_BY_TAB.general,
  to: projectSettingsPath(projectId, 'general'),
  models: [projectId],
  routeGroup: PROJECT_ROUTE_GROUP,
  parentCrumb: allProjectsCrumb(),
});

/** The project the open address names, as far as it has been loaded. */
const openProject = (projectId: string) =>
  queryClient.getQueryData<ApiProject>(projectKeys.detail(projectId));

/**
 * One project's settings, drawn inside irene's own settings route.
 *
 * Each tab is a host route of its own, so `hostRouteOf` makes every address its
 * own: moving to a tab the host still draws is a page in its own right, and
 * Back returns to the page the screen was opened from.
 */
export const ProjectSettings = createEmbeddedScreen({
  basePath: PROJECT_SETTINGS_BASE,
  defaultPath: PROJECT_SETTINGS_BASE,
  hostRouteOf: (pathname) => pathname,

  pages: [
    { path: '/', component: ProjectSettingsFallback },

    {
      path: '$projectId/settings',
      component: ProjectSettingsRoute,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: `${akMT('settings')} (${openProject(params.projectId)?.package_name ?? ''})`,
          route: HOST_ROUTE_BY_TAB.general,
          to: projectSettingsPath(params.projectId, 'general'),
          models: [params.projectId],
          routeGroup: PROJECT_ROUTE_GROUP,
          siblingRoutes: getSiblingRoutes('general'),
          parentCrumb: allProjectsCrumb(),
        }),
      },
    },

    {
      path: '$projectId/settings/analysis',
      component: ProjectSettingsAnalysisRoute,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: `${akMT('analysisSettings')} (${openProject(params.projectId)?.package_name ?? ''})`,
          route: HOST_ROUTE_BY_TAB.analysis,
          to: projectSettingsPath(params.projectId, 'analysis'),
          models: [params.projectId],
          routeGroup: PROJECT_ROUTE_GROUP,
          siblingRoutes: getSiblingRoutes('analysis'),
          parentCrumb: allProjectsCrumb(),
        }),
      },
    },

    {
      path: '$projectId/settings/integrations',
      component: ProjectSettingsIntegrationsRoute,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: `${akMT('integration')} (${openProject(params.projectId)?.package_name ?? ''})`,
          route: HOST_ROUTE_BY_TAB.integrations,
          to: projectSettingsPath(params.projectId, 'integrations'),
          models: [params.projectId],
          routeGroup: PROJECT_ROUTE_GROUP,
          siblingRoutes: getSiblingRoutes('integrations'),
          parentCrumb: allProjectsCrumb(),
        }),
      },
    },

    {
      path: '$projectId/settings/dast-automation',
      component: ProjectSettingsDastAutomationRoute,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: `${akMT('dastAutomation.title')} (${openProject(params.projectId)?.package_name ?? ''})`,
          route: HOST_ROUTE_BY_TAB['dast-automation'],
          to: projectSettingsPath(params.projectId, 'dast-automation'),
          models: [params.projectId],
          routeGroup: PROJECT_ROUTE_GROUP,
          siblingRoutes: getSiblingRoutes('dast-automation'),
          parentCrumb: allProjectsCrumb(),
        }),
      },
    },

    {
      path: '$projectId/settings/dast-automation-scenario/$id',
      component: ProjectSettingsDastScenarioRoute,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: akMT('dastAutomation.dastAutomationScenario'),
          route: DAST_SCENARIO_ROUTES.v1,
          to: dastScenarioPath(params.projectId, params.id, 'v1'),
          models: [params.projectId, params.id],
          routeGroup: PROJECT_ROUTE_GROUP,
          parentCrumb: settingsCrumb(params.projectId),
        }),
      },
    },

    {
      path: '$projectId/settings/dast-automation-scenario-v2/$id',
      component: ProjectSettingsDastScenarioV2Route,

      staticData: {
        breadcrumb: ({ params }) => ({
          title: akMT('dastAutomation.dastAutomationScenario'),
          route: DAST_SCENARIO_ROUTES.v2,
          to: dastScenarioPath(params.projectId, params.id, 'v2'),
          models: [params.projectId, params.id],
          routeGroup: PROJECT_ROUTE_GROUP,
          parentCrumb: settingsCrumb(params.projectId),
        }),
      },
    },
  ],
});
