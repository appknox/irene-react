import { createRoute, type AnyRoute } from '@tanstack/react-router';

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

import { createEmbeddedScreen } from '../create-screen';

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
const SERVICE_ACCOUNT_BASE = ORGANIZATION_SETTINGS_TABS.serviceAccount;

/*
  Which of the host's routes serves an address.

  The host has three here: the settings with their tabs, the screen a service
  account is made on, and an account's own screen. This screen draws all three,
  so moving between them is a page change and nothing more. The boundary still
  says how the address is written: within the tabs it is replaced, and opening
  an account's own page from the list is pushed, so Back returns to the list.
*/
function hostRouteOf(pathname: string) {
  if (pathname === `${SERVICE_ACCOUNT_BASE}/create`) {
    return 'service-account-create';
  }

  return pathname.startsWith(`${SERVICE_ACCOUNT_BASE}/`) ? 'service-account-details' : 'settings';
}

/**
 * Builds the two service account screens.
 *
 * They are pages of their own rather than tabs: irene puts them outside the
 * settings chrome, so they hang off the signed-in route rather than off the
 * settings.
 *
 * @param signedIn - The route that holds the session.
 * @returns The create screen and one account's own screen.
 */
function serviceAccountRoutes(signedIn: AnyRoute): AnyRoute[] {
  const createScreen = createRoute({
    getParentRoute: () => signedIn,
    path: `${SERVICE_ACCOUNT_BASE}/create`,
    component: OrganizationServiceAccountCreatePage,
    validateSearch: (search: Record<string, unknown>) => search,

    staticData: {
      pageTitle: () => akMT('serviceAccountModule.createPageTitle'),
      breadcrumb: serviceAccountCreateCrumb,
    },
  });

  const detailsScreen: AnyRoute = createRoute({
    getParentRoute: () => signedIn,
    path: `${SERVICE_ACCOUNT_BASE}/$serviceAccountId`,

    staticData: {
      pageTitle: () => akMT('serviceAccountModule.detailsPageTitle'),
      breadcrumb: (
        context: RouterPageTitleContext<'/dashboard/organization/settings/service-account/$serviceAccountId'>
      ) => serviceAccountDetailsCrumb(context.params.serviceAccountId),
    },

    component: function ServiceAccountDetails() {
      const { serviceAccountId } = detailsScreen.useParams();

      return <OrganizationServiceAccountDetailsPage serviceAccountId={Number(serviceAccountId)} />;
    },
  });

  return [createScreen, detailsScreen];
}

/** The organization's settings, tabs and all. */
export const OrganizationSettings = createEmbeddedScreen({
  basePath: SETTINGS_BASE,
  defaultPath: SETTINGS_BASE,
  layout: OrganizationSettingsWrapper,
  staticData: { breadcrumb: settingsCrumb },
  hostRouteOf,

  pages: [
    /* Asked for no tab, the settings draw themselves, as irene's index route does. */
    {
      path: '/',
      component: OrganizationSettingsPage,
      staticData: { pageTitle: () => akMT('settings') },
    },

    {
      path: 'integrations',
      component: OrganizationIntegrationsPage,

      staticData: {
        pageTitle: () => akMT('integration'),
        breadcrumb: () => settingsTabCrumb('integrations'),
      },
    },

    {
      path: 'service-account',
      component: OrganizationServiceAccountPage,

      staticData: {
        pageTitle: () => akMT('serviceAccount'),
        breadcrumb: () => settingsTabCrumb('service-account'),
      },
    },

    {
      path: 'ai-powered-features',
      component: OrganizationAiPoweredFeaturesPage,

      staticData: {
        pageTitle: () => akMT('aiPoweredFeatures'),
        breadcrumb: () => settingsTabCrumb('ai-powered-features'),
      },
    },

    /*
      The ServiceNow screen, which irene gives a route of its own under the
      integrations path. It is a page below that tab rather than a tab beside
      it, and irene nests it in the settings, so it keeps the name header and
      the row of tabs above it with the Integrations tab still marked.
    */
    {
      path: 'integrations/service-now',
      component: OrganizationServiceNowPage,

      staticData: {
        pageTitle: () => akMT('serviceNow.newTitle'),
        breadcrumb: serviceNowCrumb,
      },
    },
  ],

  extraRoutes: (signedIn) => serviceAccountRoutes(signedIn),
});
