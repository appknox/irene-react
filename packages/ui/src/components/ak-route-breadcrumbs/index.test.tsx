import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';

import { AkRouteBreadcrumbs, type RouteBreadcrumb } from '@irene/ui/ak-route-breadcrumbs';
import { saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

/** The organization, which is where this part of the product starts. */
const ORGANIZATION: RouteBreadcrumb = {
  title: 'Organization',
  route: 'authenticated.dashboard.organization.users',
  to: '/dashboard/organization/users',
  routeGroup: 'organization',
  isRootCrumb: true,
};

/** The same page as a step above another, where it is not the page being read. */
const ORGANIZATION_ABOVE: RouteBreadcrumb = { ...ORGANIZATION, isRootCrumb: false };

/** The settings, which hang off the organization. */
const SETTINGS: RouteBreadcrumb = {
  title: 'Settings',
  route: 'authenticated.dashboard.organization-settings.index',
  to: '/dashboard/organization/settings',
  routeGroup: 'organization',
  parentCrumb: ORGANIZATION_ABOVE,
};

/** One tab of the settings, with another beside it. */
const SERVICE_ACCOUNT: RouteBreadcrumb = {
  title: 'Service Account',
  route: 'authenticated.dashboard.organization-settings.service-account',
  to: '/dashboard/organization/settings/service-account',
  routeGroup: 'organization',
  siblingRoutes: ['authenticated.dashboard.organization-settings.integrations'],
  parentCrumb: SETTINGS,
};

/** The tab beside it, as a step already in the trail. */
const INTEGRATIONS: RouteBreadcrumb = {
  title: 'Integration',
  route: 'authenticated.dashboard.organization-settings.integrations',
  to: '/dashboard/organization/settings/integrations',
  routeGroup: 'organization',
};

/** Opens a screen whose route declares the crumb given, as a real route would. */
const renderAtRouteDeclaring = (crumb?: RouteBreadcrumb) => {
  const rootRoute = createRootRoute();

  const screenRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/$',
    staticData: crumb === undefined ? {} : { breadcrumb: () => crumb },
    component: AkRouteBreadcrumbs,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([screenRoute]),
    history: createMemoryHistory({ initialEntries: ['/dashboard/organization/settings/x'] }),
  });

  return render(<RouterProvider router={router} />);
};

/** What the trail reads, step by step. */
const trailOnScreen = async () =>
  (await screen.findAllByRole('listitem')).map((step) => step.textContent);

describe('Breadcrumbs', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('builds the trail from the page above the open one where nothing was recorded', async () => {
    renderAtRouteDeclaring(SETTINGS);

    expect(await screen.findByRole('link', { name: 'Organization' })).toHaveAttribute(
      'href',
      '/dashboard/organization/users'
    );

    expect(screen.getByText('Settings')).toHaveAttribute('aria-current', 'page');
  });

  it('reads the trail outermost first', async () => {
    renderAtRouteDeclaring(SERVICE_ACCOUNT);

    expect(await trailOnScreen()).toEqual(['Organization/', 'Settings/', 'Service Account']);
  });

  it('continues the trail recorded for the page the reader came from', async () => {
    saveTrail(SETTINGS.route, [ORGANIZATION_ABOVE, SETTINGS]);

    renderAtRouteDeclaring(SERVICE_ACCOUNT);

    expect(await trailOnScreen()).toEqual(['Organization/', 'Settings/', 'Service Account']);
  });

  it('replaces the last step with the page beside it', async () => {
    saveTrail(INTEGRATIONS.route, [ORGANIZATION_ABOVE, SETTINGS, INTEGRATIONS]);

    renderAtRouteDeclaring(SERVICE_ACCOUNT);

    expect(await trailOnScreen()).toEqual(['Organization/', 'Settings/', 'Service Account']);
  });

  it('draws the trail the host already worked out for this page', async () => {
    saveTrail(SERVICE_ACCOUNT.route, [SETTINGS, SERVICE_ACCOUNT]);

    renderAtRouteDeclaring(SERVICE_ACCOUNT);

    expect(await trailOnScreen()).toEqual(['Settings/', 'Service Account']);
  });

  it('draws nothing on a page the trail starts again under', () => {
    const { container } = renderAtRouteDeclaring(ORGANIZATION);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing where no open route names itself', () => {
    const { container } = renderAtRouteDeclaring();

    expect(container).toBeEmptyDOMElement();
  });
});

/** The tab a scenario is opened from, as a step above it. */
const DAST_TAB: RouteBreadcrumb = {
  title: 'DAST Automation',
  route: 'authenticated.dashboard.project.settings.dast-automation',
  to: '/dashboard/project/13/settings/dast-automation',
  routeGroup: 'project/files',
};

/** One scenario, which the screen draws under a page that names the record. */
const SCENARIO: RouteBreadcrumb = {
  title: 'DAST Automation Scenario',
  route: 'authenticated.dashboard.project.settings.dast-automation-scenario',
  to: '/dashboard/project/13/settings/dast-automation-scenario/7',
  models: ['13', '7'],
  routeGroup: 'project/files',
  parentCrumb: DAST_TAB,
};

/** Opens a screen whose pages name the records they are of, as an embedded screen's do. */
const renderScreenAtScenario = () => {
  const rootRoute = createRootRoute();

  const tabRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/dashboard/project/$projectId/settings/dast-automation',
    component: () => <AkRouteBreadcrumbs />,
  });

  const scenarioRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/dashboard/project/$projectId/settings/dast-automation-scenario/$id',
    staticData: { breadcrumb: () => SCENARIO },
    component: AkRouteBreadcrumbs,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([tabRoute, scenarioRoute]),

    history: createMemoryHistory({
      initialEntries: ['/dashboard/project/13/settings/dast-automation-scenario/7'],
    }),
  });

  render(<RouterProvider router={router} />);

  return router;
};

describe('a step of a page the screen draws itself', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    setHostNavigation(undefined);
  });

  /*
    The host is not on a route of its own per page of the screen, so asking it
    to open an address it believes it is already at moves nothing.
  */
  it('is opened by the screen rather than handed to the host', async () => {
    const user = userEvent.setup();
    const askHost = vi.fn();

    setHostNavigation(askHost);

    const router = renderScreenAtScenario();

    await user.click(await screen.findByRole('link', { name: 'DAST Automation' }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard/project/13/settings/dast-automation')
    );

    expect(askHost).not.toHaveBeenCalled();
  });
});

/** The project's uploads, which the other app draws under the same base as the screen's pages. */
const ALL_UPLOADS: RouteBreadcrumb = {
  title: 'All Uploads',
  route: 'authenticated.dashboard.project.files',
  to: '/dashboard/project/13/files',
  models: ['13'],
  routeGroup: 'project/files',
};

/** The settings, reached from the uploads. */
const SETTINGS_FROM_UPLOADS: RouteBreadcrumb = {
  title: 'Settings',
  route: 'authenticated.dashboard.project.settings.index',
  to: '/dashboard/project/13/settings',
  models: ['13'],
  routeGroup: 'project/files',
  parentCrumb: ALL_UPLOADS,
};

/** Opens a screen whose pages sit under a base the other app also draws pages under. */
const renderScreenUnderSharedBase = () => {
  const rootRoute = createRootRoute();

  const baseRoute = createRoute({ getParentRoute: () => rootRoute, path: '/dashboard/project' });

  const settingsRoute = createRoute({
    getParentRoute: () => baseRoute,
    path: '$projectId/settings',
    staticData: { breadcrumb: () => SETTINGS_FROM_UPLOADS },
    component: AkRouteBreadcrumbs,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([baseRoute.addChildren([settingsRoute])]),
    history: createMemoryHistory({ initialEntries: ['/dashboard/project/13/settings'] }),
  });

  render(<RouterProvider router={router} />);

  return router;
};

describe('a step the screen has no page for', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    setHostNavigation(undefined);
  });

  it('is handed to the host even where it sits under the base the screen draws under', async () => {
    const user = userEvent.setup();
    const askHost = vi.fn();

    setHostNavigation(askHost);

    const router = renderScreenUnderSharedBase();

    await user.click(await screen.findByRole('link', { name: 'All Uploads' }));

    await waitFor(() => expect(askHost).toHaveBeenCalledWith('/dashboard/project/13/files'));

    expect(router.state.location.pathname).toBe('/dashboard/project/13/settings');
  });
});
