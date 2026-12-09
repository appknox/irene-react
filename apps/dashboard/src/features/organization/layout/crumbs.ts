import { akMT } from '@irene/translations/intl';
import { registerCrumbs, type TrailCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

import { ORGANIZATION_SETTINGS_TABS } from './settings-tabs';
import { ORGANIZATION_TABS } from './tabs';

/*
  What each of these pages is called in the trail above it, and how the trail is built
  from one page to the next.

  The trail both apps keep records the host's own name for each step, so these declare
  them: a step recorded by irene and one recorded here are then the same step, and moving
  between a page irene draws and one this app draws keeps a single trail. The titles,
  the pages counted as beside one another and the page named above each one are irene's,
  from the controllers under `app/controllers/authenticated/dashboard/organization` and
  `.../organization-settings`.
*/

/** How the host names the organization's own pages. */
const ORGANIZATION_ROUTE = 'authenticated.dashboard.organization';

/** How the host names the pages under the organization's settings. */
const SETTINGS_ROUTE = 'authenticated.dashboard.organization-settings';

/** The part of the product these pages belong to. A trail does not carry across from another. */
const ROUTE_GROUP = 'organization';

/** The organization's panes, which are pages of one route of the host's. */
type OrganizationPane = 'namespaces' | 'users' | 'teams';

/** The settings' tabs, which are pages of one route of the host's. */
type SettingsTab = 'integrations' | 'service-account' | 'ai-powered-features';

/** What each tab is called, read when the trail is drawn so it follows the locale. */
const TAB_TITLES: Record<SettingsTab, () => string> = {
  integrations: () => akMT('integration'),
  'service-account': () => akMT('serviceAccount'),
  'ai-powered-features': () => akMT('aiPoweredFeatures'),
};

/**
 * One of the organization's panes.
 *
 * Each is the top of this part of the product: landing on one starts the trail
 * again, which is why the organization itself shows none.
 *
 * @param pane - Which pane.
 * @returns The step that pane stands for.
 */
export function organizationCrumb(pane: OrganizationPane): TrailCrumb {
  const beside = (['namespaces', 'users', 'teams'] as const).filter((other) => other !== pane);

  return {
    title: akMT('organization'),
    route: `${ORGANIZATION_ROUTE}.${pane}`,
    to: ORGANIZATION_TABS[pane],
    routeGroup: ROUTE_GROUP,
    isRootCrumb: true,
    siblingRoutes: beside.map((other) => `${ORGANIZATION_ROUTE}.${other}`),
  };
}

/** The organization itself, as the step above its settings. irene links it to the members. */
export const organizationParentCrumb = (): TrailCrumb => ({
  title: akMT('organization'),
  route: `${ORGANIZATION_ROUTE}.users`,
  to: ORGANIZATION_TABS.users,
  routeGroup: ROUTE_GROUP,
});

/** The settings themselves, which every page under them hangs off. */
export const settingsCrumb = (): TrailCrumb => ({
  title: akMT('settings'),
  route: `${SETTINGS_ROUTE}.index`,
  to: ORGANIZATION_SETTINGS_TABS.settings,
  routeGroup: ROUTE_GROUP,
  parentCrumb: organizationParentCrumb(),
});

/**
 * One tab of the settings.
 *
 * The tabs are beside one another, so moving along the row replaces the step
 * rather than adding to it.
 *
 * @param tab - Which tab.
 * @returns The step that tab stands for.
 */
export function settingsTabCrumb(tab: SettingsTab): TrailCrumb {
  const beside = (Object.keys(TAB_TITLES) as SettingsTab[]).filter((other) => other !== tab);

  return {
    title: TAB_TITLES[tab](),
    route: `${SETTINGS_ROUTE}.${tab}`,
    to: `${ORGANIZATION_SETTINGS_TABS.settings}/${tab}`,
    routeGroup: ROUTE_GROUP,
    siblingRoutes: beside.map((other) => `${SETTINGS_ROUTE}.${other}`),
    parentCrumb: settingsCrumb(),
  };
}

/**
 * The ServiceNow screen, which hangs off the integrations tab.
 *
 * irene gives it a route of its own under the integrations path, so it is a page
 * below that tab rather than a tab beside it.
 */
export const serviceNowCrumb = (): TrailCrumb => ({
  title: akMT('serviceNow.newTitle'),
  route: `${SETTINGS_ROUTE}.service-now`,
  to: ORGANIZATION_SETTINGS_TABS.serviceNow,
  routeGroup: ROUTE_GROUP,
  parentCrumb: settingsTabCrumb('integrations'),
});

/** The screen a service account is made on, which hangs off the accounts themselves. */
export const serviceAccountCreateCrumb = (): TrailCrumb => ({
  title: akMT('create'),
  route: 'authenticated.dashboard.service-account-create',
  to: `${ORGANIZATION_SETTINGS_TABS.serviceAccount}/create`,
  routeGroup: ROUTE_GROUP,
  parentCrumb: settingsTabCrumb('service-account'),
});

/**
 * One service account's own screen.
 *
 * @param serviceAccountId - Which account, which tells one account's screen from another's.
 * @returns The step that screen stands for.
 */
export const serviceAccountDetailsCrumb = (serviceAccountId: string): TrailCrumb => ({
  title: akMT('viewOrEdit'),
  route: 'authenticated.dashboard.service-account-details',
  to: `${ORGANIZATION_SETTINGS_TABS.serviceAccount}/${serviceAccountId}`,
  models: [serviceAccountId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: settingsTabCrumb('service-account'),
});

/*
  Registered so a step the host recorded can be read back: its record names the page by
  the host's own route name and nothing more, and these say what that page is called
  here, where it leads, and which pages stand beside it.
*/
registerCrumbs(() => [
  organizationCrumb('namespaces'),
  organizationCrumb('users'),
  organizationCrumb('teams'),
  settingsCrumb(),
  settingsTabCrumb('integrations'),
  settingsTabCrumb('service-account'),
  settingsTabCrumb('ai-powered-features'),
  serviceNowCrumb(),
  serviceAccountCreateCrumb(),
]);
