import { createFileRoute } from '@tanstack/react-router';

import {
  sbomComponentDetailsRouteCrumb,
  sbomComponentDetailsTitle,
} from '@/features/sbom/utils/crumbs';

import { SbomComponentPageSkeleton } from '@/features/sbom/pages/component-details/page-skeleton';
import { loadSbomComponentDetails } from '@/features/sbom/queries/app-name';
import { SbomComponentDetailsRouteScreen } from '@/features/sbom/route-screens';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* One component of a scan, under the parent it was opened from; `0` for none. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId'
)({
  staticData: {
    pageTitle: sbomRouteTitle(sbomComponentDetailsTitle),
    breadcrumb: sbomComponentDetailsRouteCrumb,
  },

  /*
    The component, its scan and the app's name are read first; a refused one
    fails the route. The router knows this route by its component and parent,
    not its tab, so the options below read it once each time another pair is
    opened and never for a change of tab. Nothing is kept for a later opening,
    and a preload reads nothing.
  */
  loader: ({ context, params }) =>
    context.hasSbom ? loadSbomComponentDetails(params.sbomComponentId) : undefined,
  staleTime: Infinity,
  gcTime: 0,
  preload: false,

  pendingComponent: SbomComponentPageSkeleton,
  component: SbomComponentDetailsRouteScreen,
});
