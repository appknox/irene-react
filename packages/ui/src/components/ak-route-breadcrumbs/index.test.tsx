import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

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
