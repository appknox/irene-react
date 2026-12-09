import { createRootRoute, createRoute, Outlet } from '@tanstack/react-router';

import { getStoredSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  serviceAccountCreateCrumb,
  serviceAccountDetailsCrumb,
  serviceNowCrumb,
  settingsCrumb,
  settingsTabCrumb,
} from '@/features/organization/layout/crumbs';

import { OrganizationSettingsWrapper } from '@/features/organization';
import { ORGANIZATION_SETTINGS_TABS } from '@/features/organization/layout/settings-tabs';
import { OrganizationAiPoweredFeaturesPage } from '@/features/organization/pages/ai-powered-features';
import { OrganizationIntegrationsPage } from '@/features/organization/pages/integrations';
import { OrganizationServiceAccountPage } from '@/features/organization/pages/service-account';
import { OrganizationServiceAccountCreatePage } from '@/features/organization/pages/service-account/create';
import { OrganizationServiceAccountDetailsPage } from '@/features/organization/pages/service-account/details';
import { OrganizationServiceNowPage } from '@/features/organization/pages/service-now';
import { OrganizationSettingsPage } from '@/features/organization/pages/settings';
import type { RouterPageTitleContext } from '@/router';

import { EmbeddedScreen } from './embedded-screen';

/*
  The organization's settings and everything under them, as one component.

  The four tabs are routes of a router of its own, so a tab is a link and the
  open one can be told from the address. The ServiceNow screen is a route under
  the settings as well, so the name header and the tabs stay above it. The two
  service account screens are routes of it too, outside the settings chrome as
  irene puts them.

  The host serves those two from routes of its own, and mounts this same screen
  on each, so either address opens here on a reload or a shared link. Reached
  from the list, though, they are opened in place: handing the address back would
  have the host swap its template and put this screen up again from nothing, for
  a page it already has. So the screen stays mounted and the address is written
  to match, which is what makes opening an account no slower than opening a tab.
*/

const SETTINGS_BASE = ORGANIZATION_SETTINGS_TABS.settings;

/** Where the screen opens when the address names none of its pages. */
const DEFAULT_PAGE = SETTINGS_BASE;

/** Whether an address is one of this screen's pages: the settings and everything under them. */
function drawsAddress(pathname: string) {
  return pathname.startsWith(SETTINGS_BASE);
}

/** The page the address names, or the settings themselves where it names none of them. */
function openingPage() {
  const { pathname, search } = window.location;

  return drawsAddress(pathname) ? `${pathname}${search}` : DEFAULT_PAGE;
}

/*
  Which of the host's routes serves an address.

  The host has three here: the settings with their tabs, the screen a service
  account is made on, and an account's own screen. This screen draws all three,
  so moving between them is a page change and nothing more. The boundary still
  says how the address is written: within the tabs it is replaced, and opening
  an account's own page from the list is pushed, so Back returns to the list.
*/
function hostRouteOf(pathname: string) {
  const serviceAccount = ORGANIZATION_SETTINGS_TABS.serviceAccount;

  if (pathname === `${serviceAccount}/create`) {
    return 'service-account-create';
  }

  return pathname.startsWith(`${serviceAccount}/`) ? 'service-account-details' : 'settings';
}

const rootRoute = createRootRoute({ component: Outlet });

/*
  The signed-in account, under the id the pages ask for it by. It matches no
  path of its own; it is here so they find the session where they look.
*/
const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_authenticated',
  beforeLoad: () => ({ session: getStoredSession() }),
});

/* The settings, which their own tabs sit above. */
const settingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: SETTINGS_BASE,
  component: OrganizationSettingsWrapper,

  staticData: { breadcrumb: settingsCrumb },
});

const tabRoutes = [
  {
    path: 'integrations' as const,
    component: OrganizationIntegrationsPage,
    title: () => akMT('integration'),
  },
  {
    path: 'service-account' as const,
    component: OrganizationServiceAccountPage,
    title: () => akMT('serviceAccount'),
  },
  {
    path: 'ai-powered-features' as const,
    component: OrganizationAiPoweredFeaturesPage,
    title: () => akMT('aiPoweredFeatures'),
  },
].map(({ path, component, title }) =>
  createRoute({
    getParentRoute: () => settingsRoute,
    path,
    component,
    validateSearch: (search: Record<string, unknown>) => search,

    staticData: {
      pageTitle: title,
      breadcrumb: () => settingsTabCrumb(path),
    },
  })
);

/* Asked for no tab, the settings draw themselves, as irene's index route does. */
const indexRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: '/',
  component: OrganizationSettingsPage,
  staticData: { pageTitle: () => akMT('settings') },
});

/*
  The ServiceNow screen, which irene gives a route of its own under the
  integrations path. It is a page below that tab rather than a tab beside it,
  and irene nests it in the settings, so it hangs off them and keeps the name
  header and the row of tabs above it with the Integrations tab still marked.
*/
const serviceNowRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: 'integrations/service-now',
  component: OrganizationServiceNowPage,
  validateSearch: (search: Record<string, unknown>) => search,

  staticData: {
    pageTitle: () => akMT('serviceNow.newTitle'),
    breadcrumb: serviceNowCrumb,
  },
});

/*
  The two service account screens. They are pages of their own rather than tabs:
  irene puts them outside the settings chrome, so they hang off the signed-in
  route rather than off the settings.
*/
const serviceAccountCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: `${ORGANIZATION_SETTINGS_TABS.serviceAccount}/create`,
  component: OrganizationServiceAccountCreatePage,
  validateSearch: (search: Record<string, unknown>) => search,

  staticData: {
    pageTitle: () => akMT('serviceAccountModule.createPageTitle'),
    breadcrumb: serviceAccountCreateCrumb,
  },
});

const serviceAccountDetailsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: `${ORGANIZATION_SETTINGS_TABS.serviceAccount}/$serviceAccountId`,

  staticData: {
    pageTitle: () => akMT('serviceAccountModule.detailsPageTitle'),
    breadcrumb: (
      context: RouterPageTitleContext<'/dashboard/organization/settings/service-account/$serviceAccountId'>
    ) => serviceAccountDetailsCrumb(context.params.serviceAccountId),
  },

  component: function ServiceAccountDetails() {
    const { serviceAccountId } = serviceAccountDetailsRoute.useParams();

    return <OrganizationServiceAccountDetailsPage serviceAccountId={Number(serviceAccountId)} />;
  },
});

const routeTree = rootRoute.addChildren([
  authenticatedRoute.addChildren([
    serviceAccountCreateRoute,
    serviceAccountDetailsRoute,
    settingsRoute.addChildren([indexRoute, ...tabRoutes, serviceNowRoute]),
  ]),
]);

/** The organization's settings, tabs and all. */
export function OrganizationSettings() {
  return (
    <EmbeddedScreen
      routeTree={routeTree}
      openingAddress={openingPage()}
      defaultAddress={DEFAULT_PAGE}
      hostRouteOf={hostRouteOf}
      drawsAddress={drawsAddress}
    />
  );
}
