import { createFileRoute } from '@tanstack/react-router';

import { SbomAppsRouteScreen } from '@/features/sbom/route-screens';
import { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';
import { sbomAppsCrumb, sbomAppsTitle } from '@/features/sbom/utils/crumbs';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* The apps with an SBOM, narrowed and paged through the address. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom/apps')({
  staticData: {
    pageTitle: sbomRouteTitle(sbomAppsTitle),
    breadcrumb: sbomAppsCrumb,
  },

  validateSearch: appsSearchSchema,

  component: SbomAppsRouteScreen,
});
