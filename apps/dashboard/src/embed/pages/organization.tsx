import { redirect } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';

import { OrganizationLayout } from '@/features/organization';
import { organizationCrumb } from '@/features/organization/layout/crumbs';
import { ORGANIZATION_TABS } from '@/features/organization/layout/tabs';
import { OrganizationNamespacesPage } from '@/features/organization/pages/namespaces';
import { OrganizationTeamsPage } from '@/features/organization/pages/teams';
import { OrganizationUsersPage } from '@/features/organization/pages/users';

import { createEmbeddedScreen } from './create-screen';

/*
  The organization, as one component.

  It draws what the host's organization route holds: the name, the tabs and the
  pane each tab names. Those panes are routes of a router of its own, so a tab
  is a link and the open one can be told from the address. The settings are the
  host's own route, and the screen beside this one.
*/

const ORGANIZATION_BASE = '/dashboard/organization';

/** Where the screen opens when the address names none of its panes. */
const DEFAULT_PANE = ORGANIZATION_TABS.namespaces;

/** The organization screen, tabs and all. */
export const Organization = createEmbeddedScreen({
  basePath: ORGANIZATION_BASE,
  defaultPath: DEFAULT_PANE,
  layout: OrganizationLayout,

  /* The settings are the screen beside this one. */
  handedOverPaths: [`${ORGANIZATION_BASE}/settings`],

  /* The host serves every pane from one route, so the screen moves between them itself. */
  hostRouteOf: () => 'organization',

  pages: [
    /* The organization has no landing pane; asked for none, it opens the first. */
    {
      path: '/',
      beforeLoad: () => {
        throw redirect({ to: DEFAULT_PANE, replace: true });
      },
    },

    {
      path: 'namespaces',
      component: OrganizationNamespacesPage,

      staticData: {
        pageTitle: () => akMT('namespaces'),

        /* The root of the organization's trail: landing here starts it again. */
        breadcrumb: () => organizationCrumb('namespaces'),
      },
    },

    {
      path: 'users',
      component: OrganizationUsersPage,

      staticData: {
        pageTitle: () => akMT('users'),
        breadcrumb: () => organizationCrumb('users'),
      },
    },

    {
      path: 'teams',
      component: OrganizationTeamsPage,

      staticData: {
        pageTitle: () => akMT('teams'),
        breadcrumb: () => organizationCrumb('teams'),
      },
    },
  ],
});
