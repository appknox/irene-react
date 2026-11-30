import { createRootRoute, createRoute, Outlet } from '@tanstack/react-router';

import { getStoredSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  serviceAccountCreateCrumb,
  serviceAccountDetailsCrumb,
  settingsCrumb,
  settingsTabCrumb,
} from '@/features/organization/layout/crumbs';

import { OrganizationSettingsWrapper } from '@/features/organization';
import { ORGANIZATION_SETTINGS_TABS } from '@/features/organization/layout/settings-tabs';
import { OrganizationAiPoweredFeaturesPage } from '@/features/organization/pages/ai-powered-features';
import { OrganizationIntegrationsPage } from '@/features/organization/pages/integrations';
import { OrganizationServiceAccountCreatePage } from '@/features/organization/pages/service-account/create';
import { OrganizationServiceAccountDetailsPage } from '@/features/organization/pages/service-account/details';
import { OrganizationServiceAccountPage } from '@/features/organization/pages/service-account';
import { OrganizationSettingsPage } from '@/features/organization/pages/settings';

import type { RouterPageTitleContext } from '@/router';

import { EmbeddedScreen } from './embedded-screen';

/*
  The organization's settings and everything under them, as one component.

  The four tabs are routes of a router of its own, so a tab is a link and the
  open one can be told from the address. The two service account screens are
  routes of it too — they are pages under the settings, even though the host
  serves each from a route of its own, so opening one is handed back to the host
  and it mounts this screen again at that page.
*/

const SETTINGS_BASE = ORGANIZATION_SETTINGS_TABS.settings;

/** Where the screen opens when the address names none of its pages. */
const DEFAULT_PAGE = SETTINGS_BASE;

/** The page the address names, or the settings themselves where it names none of them. */
function openingPage() {
  const { pathname, search } = window.location;

  return pathname.startsWith(SETTINGS_BASE) ? `${pathname}${search}` : DEFAULT_PAGE;
}

/*
  Which of the host's routes serves an address.

  The host has three here: the settings with their tabs, the screen a service
  account is made on, and an account's own screen. The tabs are this screen's to
  move between; the other two are handed back, so the host transitions with us
  and its navigation, its title and its own breadcrumbs follow.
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
    breadcrumb: (context: RouterPageTitleContext<'/dashboard/organization/settings/service-account/$serviceAccountId'>) =>
      serviceAccountDetailsCrumb(context.params.serviceAccountId),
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
    settingsRoute.addChildren([indexRoute, ...tabRoutes]),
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
    />
  );
}
