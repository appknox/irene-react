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
import { registerCrumbs, saveTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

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

/** A scan's results, whose route takes the scan from its address. */
const scanCrumb = (to: string): RouteBreadcrumb => ({
  title: 'Scan Results',
  route: 'authenticated.dashboard.store-release-readiness.scan-results',
  to,
  routeGroup: 'store-release-readiness',
});

/**
 * Opens a finding under a scan, with the scan's results as a route of this
 * screen's own, and the step above the finding pointing at the address given.
 */
const renderFindingUnder = (parentAddress: string) => {
  const rootRoute = createRootRoute();

  const scanRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/scan-results/$scanId',
    component: () => <p>Scan page</p>,
  });

  const findingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/scan-results/$scanId/findings/$findingId',
    staticData: {
      breadcrumb: () => ({
        title: 'Policy Details',
        route: 'authenticated.dashboard.store-release-readiness.finding',
        to: '/scan-results/7/findings/9',
        routeGroup: 'store-release-readiness',
        parentCrumb: scanCrumb(parentAddress),
      }),
    },
    component: AkRouteBreadcrumbs,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([scanRoute, findingRoute]),
    history: createMemoryHistory({ initialEntries: ['/scan-results/7/findings/9'] }),
  });

  render(<RouterProvider router={router} />);

  return router;
};

/** What the trail reads, step by step. */
const trailOnScreen = async () =>
  (await screen.findAllByRole('listitem')).map((step) => step.textContent);

describe('Breadcrumbs', () => {
  const askHost = vi.fn<(address: string) => void>();

  beforeEach(() => {
    window.sessionStorage.clear();
    setHostNavigation(askHost);
  });

  afterEach(() => {
    setHostNavigation(undefined);
    askHost.mockReset();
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

  it('opens a page whose route takes a parameter in place rather than through the host', async () => {
    const router = renderFindingUnder('/scan-results/7');

    await userEvent.click(await screen.findByRole('link', { name: 'Scan Results' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/scan-results/7'));

    expect(await screen.findByText('Scan page')).toBeInTheDocument();
    expect(askHost).not.toHaveBeenCalled();
  });

  it('links a step the host recorded for one record to that record’s page', async () => {
    const scan = scanCrumb('/scan-results/7');

    registerCrumbs(([scanId]) =>
      scanId === undefined ? [] : [scanCrumb(`/scan-results/${scanId}`)]
    );

    saveTrail(scan.route, [{ title: scan.title, route: scan.route, models: ['7'] }]);

    renderFindingUnder('/scan-results/7');

    expect(await screen.findByRole('link', { name: 'Scan Results' })).toHaveAttribute(
      'href',
      '/scan-results/7'
    );
  });

  it('hands the host an address none of its own routes matches', async () => {
    const router = renderFindingUnder('/dashboard/projects');

    await userEvent.click(await screen.findByRole('link', { name: 'Scan Results' }));

    expect(askHost).toHaveBeenCalledWith('/dashboard/projects');
    expect(router.state.location.pathname).toBe('/scan-results/7/findings/9');
  });

  it('hands the host an address that runs past the end of its own routes', async () => {
    renderFindingUnder('/scan-results/7/settings');

    await userEvent.click(await screen.findByRole('link', { name: 'Scan Results' }));

    expect(askHost).toHaveBeenCalledWith('/scan-results/7/settings');
  });
});
