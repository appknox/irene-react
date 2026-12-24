import { createFileRoute } from '@tanstack/react-router';

import {
  sbomComponentInsightsRouteCrumb,
  sbomComponentInsightsTitle,
} from '@/features/sbom/utils/crumbs';

import { SbomComponentPageSkeleton } from '@/features/sbom/pages/component-details/page-skeleton';
import { loadSbomComponentDetails } from '@/features/sbom/queries/app-name';
import { SbomComponentInsightsRouteScreen } from '@/features/sbom/route-screens';
import { sbomInsightsSearchSchema } from '@/features/sbom/utils/insights-search-schema';

/* What the vulnerabilities of one component mean for the app. A page of its own, outside the tabs of the details. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId_/insights'
)({
  staticData: {
    pageTitle: sbomComponentInsightsTitle,
    breadcrumb: sbomComponentInsightsRouteCrumb,
  },

  validateSearch: sbomInsightsSearchSchema,

  /*
    Read as the component details are: once each time a component and parent are
    opened, and never for a change of vulnerability, which the router does not
    know this route by.
  */
  loader: ({ params }) => loadSbomComponentDetails(params.sbomComponentId),
  staleTime: Infinity,
  gcTime: 0,
  preload: false,

  pendingComponent: SbomComponentPageSkeleton,
  component: SbomComponentInsightsRouteScreen,
});
