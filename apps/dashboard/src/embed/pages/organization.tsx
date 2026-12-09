import { createRootRoute, createRoute, Outlet, redirect } from '@tanstack/react-router';

import { getStoredSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { OrganizationLayout } from '@/features/organization';
import { organizationCrumb } from '@/features/organization/layout/crumbs';
import { ORGANIZATION_TABS } from '@/features/organization/layout/tabs';
import { OrganizationNamespacesPage } from '@/features/organization/pages/namespaces';
import { OrganizationTeamsPage } from '@/features/organization/pages/teams';
import { OrganizationUsersPage } from '@/features/organization/pages/users';

import { EmbeddedScreen } from './embedded-screen';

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

/* The host serves every pane from one route, so the screen moves between them itself. */
const hostRouteOf = () => 'organization';

/* Whether an address is one of this screen's panes. The settings are the screen beside it. */
function drawsAddress(pathname: string) {
  return (
    pathname.startsWith(ORGANIZATION_BASE) && !pathname.startsWith(`${ORGANIZATION_BASE}/settings`)
  );
}

/** The pane the address names, or the first where it names none of them. */
function openingPane() {
  const { pathname, search } = window.location;

  return drawsAddress(pathname) ? `${pathname}${search}` : DEFAULT_PANE;
}

const rootRoute = createRootRoute({ component: Outlet });

/*
  The signed-in account, under the id the panes ask for it by. It matches no
  path of its own; it is here so they find the session where they look.
*/
const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_authenticated',
  beforeLoad: () => ({ session: getStoredSession() }),
});

const organizationRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: ORGANIZATION_BASE,
  component: OrganizationLayout,
});

/*
  Each pane keeps its list's state in the search, and a link between panes
  carries it. The search is taken as it comes rather than validated: the panes
  read what they know by name and fall back where the address names nothing,
  and the host's own address may carry parameters of its own.
*/
const paneRoutes = [
  {
    path: 'namespaces' as const,
    component: OrganizationNamespacesPage,
    title: () => akMT('namespaces'),
  },
  { path: 'users' as const, component: OrganizationUsersPage, title: () => akMT('users') },
  { path: 'teams' as const, component: OrganizationTeamsPage, title: () => akMT('teams') },
].map(({ path, component, title }) =>
  createRoute({
    getParentRoute: () => organizationRoute,
    path,
    component,
    validateSearch: (search: Record<string, unknown>) => search,

    staticData: {
      pageTitle: title,

      /* The root of the organization's trail: landing here starts it again, as irene does. */
      breadcrumb: () => organizationCrumb(path),
    },
  })
);

/* The organization has no landing pane; asked for none, it opens the first. */
const indexRoute = createRoute({
  getParentRoute: () => organizationRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: DEFAULT_PANE, replace: true });
  },
});

const routeTree = rootRoute.addChildren([
  authenticatedRoute.addChildren([organizationRoute.addChildren([indexRoute, ...paneRoutes])]),
]);

/** The organization screen, tabs and all. */
export function Organization() {
  return (
    <EmbeddedScreen
      routeTree={routeTree}
      openingAddress={openingPane()}
      defaultAddress={DEFAULT_PANE}
      hostRouteOf={hostRouteOf}
      drawsAddress={drawsAddress}
    />
  );
}
