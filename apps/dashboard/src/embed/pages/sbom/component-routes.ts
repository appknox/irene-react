import { createRoute, redirect, type AnyRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';

import {
  sbomComponentDetailsRouteCrumb,
  sbomComponentDetailsTitle,
} from '@/features/sbom/utils/crumbs';

import { loadSbomComponentDetails } from '@/features/sbom/queries/app-name';
import { sbomPath } from '@/features/sbom/utils/paths';

import { handOverCrossing } from './host-crossing';
import { writeScreenAddress } from './in-place-moves';
import { SbomComponentDetails, SbomComponentWait } from './pages';

/** The name irene records the page's trail under, which is its parent route's. */
const HOST_ROUTE = 'authenticated.dashboard.sbom.component-details';

/**
 * A component's details, with a child for each tab.
 *
 * A branch of its own rather than a page of the screen's declaration, which has
 * no loader. The options are the standalone route's: the records are read once
 * each time a component and parent are opened, never for a change of tab, and
 * nothing is kept for a later opening. `beforeLoad` runs before the loader, so
 * a component the host takes is never read.
 *
 * @param signedIn - The screen's signed-in route, which the branch hangs off.
 * @returns The branch, which wins over the screen's `components/$` page.
 */
export function createComponentRoutes(signedIn: AnyRoute): AnyRoute[] {
  const component = createRoute({
    getParentRoute: () => signedIn,
    path: '/dashboard/sbom/apps/$sbomProjectId/scans/$sbomFileId/components/$sbomComponentId/$sbomComponentParentId',

    staticData: {
      pageTitle: sbomComponentDetailsTitle,

      /* Under irene's own name, so the trail irene worked out for the page is the one drawn. */
      breadcrumb: (context) => ({ ...sbomComponentDetailsRouteCrumb(context), route: HOST_ROUTE }),
    },

    beforeLoad: handOverCrossing,
    loader: ({ params }) => loadSbomComponentDetails(params.sbomComponentId),
    staleTime: Infinity,
    gcTime: 0,
    preload: false,

    pendingComponent: SbomComponentWait,
    component: SbomComponentDetails,
  });

  /* The browser tab is named by the open child alone, so each carries the whole title. */
  const overview = createRoute({
    getParentRoute: () => component,
    path: 'overview',
    staticData: { pageTitle: () => `${akMT('overview')} | ${sbomComponentDetailsTitle()}` },
  });

  const vulnerabilities = createRoute({
    getParentRoute: () => component,
    path: 'vulnerabilities',
    staticData: { pageTitle: () => `${akMT('vulnerabilities')} | ${sbomComponentDetailsTitle()}` },
  });

  /* The bare address opens the overview, under the same parent and in the same entry. */
  const bare = createRoute({
    getParentRoute: () => component,
    path: '/',
    beforeLoad: ({ params }) => {
      const overviewAddress = sbomPath({
        page: 'componentDetails',
        tab: 'overview',
        projectId: params.sbomProjectId,
        fileId: params.sbomFileId,
        componentId: params.sbomComponentId,
        parentId: params.sbomComponentParentId,
      });

      writeScreenAddress(overviewAddress, true);

      throw redirect({ to: overviewAddress, replace: true });
    },
  });

  return [component.addChildren([bare, overview, vulnerabilities])];
}
