import { describe, expect, it } from 'vitest';

import {
  ALL_PROJECTS_ROUTE,
  DAST_SCENARIO_ROUTES,
  HOST_ROUTE_BY_TAB,
  PROJECT_FILES_ROUTE,
  PROJECT_ROUTE_GROUP,
  SCAN_DETAILS_ROUTE,
} from '@/features/projects/pages/project-settings/utils/navigation';

import { addressOfCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

// Importing the screen registers the declaration and the resolver this file reads back.
import '@/embed/pages/project-settings';

/**
 * Builds a step of a trail as the host records one: a route name and the ids
 * it is of, with no address of its own.
 *
 * @param route - The host route the step is of.
 * @param models - The ids that route is of.
 * @returns The step.
 */
const hostCrumb = (route: string, models: string[] = []) => ({
  title: 'Settings',
  route,
  models,
  routeGroup: PROJECT_ROUTE_GROUP,
});

describe('addressing a step the host recorded', () => {
  it('addresses each settings tab', () => {
    expect(addressOfCrumb(hostCrumb(HOST_ROUTE_BY_TAB.general, ['13']))).toBe(
      '/dashboard/project/13/settings'
    );

    expect(addressOfCrumb(hostCrumb(HOST_ROUTE_BY_TAB.analysis, ['13']))).toBe(
      '/dashboard/project/13/settings/analysis'
    );

    expect(addressOfCrumb(hostCrumb(HOST_ROUTE_BY_TAB.integrations, ['13']))).toBe(
      '/dashboard/project/13/settings/integrations'
    );

    expect(addressOfCrumb(hostCrumb(HOST_ROUTE_BY_TAB['dast-automation'], ['13']))).toBe(
      '/dashboard/project/13/settings/dast-automation'
    );
  });

  it('addresses a scenario of either generation', () => {
    expect(addressOfCrumb(hostCrumb(DAST_SCENARIO_ROUTES.v1, ['13', '7']))).toBe(
      '/dashboard/project/13/settings/dast-automation-scenario/7'
    );

    expect(addressOfCrumb(hostCrumb(DAST_SCENARIO_ROUTES.v2, ['13', '7']))).toBe(
      '/dashboard/project/13/settings/dast-automation-scenario-v2/7'
    );
  });

  it('addresses the host pages a trail into these settings comes through', () => {
    expect(addressOfCrumb(hostCrumb(PROJECT_FILES_ROUTE, ['13']))).toBe(
      '/dashboard/project/13/files'
    );

    expect(addressOfCrumb(hostCrumb(SCAN_DETAILS_ROUTE, ['991']))).toBe('/dashboard/file/991');
  });

  it('addresses the listing, which this screen declares rather than resolves', () => {
    expect(addressOfCrumb(hostCrumb(ALL_PROJECTS_ROUTE))).toBe('/dashboard/projects');
  });

  it('addresses nothing for a step naming no project', () => {
    expect(addressOfCrumb(hostCrumb(HOST_ROUTE_BY_TAB.general))).toBeUndefined();
  });

  it('addresses nothing for a scenario step naming no scenario', () => {
    expect(addressOfCrumb(hostCrumb(DAST_SCENARIO_ROUTES.v1, ['13']))).toBeUndefined();
  });

  it('addresses nothing for a route this screen does not draw', () => {
    expect(
      addressOfCrumb(hostCrumb('authenticated.dashboard.billing', ['13', '7']))
    ).toBeUndefined();
  });

  it('keeps an address a step already carries', () => {
    expect(
      addressOfCrumb({ ...hostCrumb(HOST_ROUTE_BY_TAB.general, ['13']), to: '/elsewhere' })
    ).toBe('/elsewhere');
  });
});
