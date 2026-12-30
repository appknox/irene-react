import { createFileRoute } from '@tanstack/react-router';

import { SbomScanPageSkeleton } from '@/features/sbom/pages/scan-details/page-skeleton';
import { loadSbomScanDetails } from '@/features/sbom/queries/app-name';
import { SbomScanDetailsRouteScreen } from '@/features/sbom/route-screens';
import { sbomScanDetailsRouteCrumb, sbomScanDetailsTitle } from '@/features/sbom/utils/crumbs';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';
import { scanDetailsSearchSchema } from '@/features/sbom/utils/scan-details-search-schema';

/* One scan's components and vulnerabilities, narrowed through the address. */
export const Route = createFileRoute(
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId'
)({
  staticData: {
    pageTitle: sbomRouteTitle(sbomScanDetailsTitle),
    breadcrumb: sbomScanDetailsRouteCrumb,
  },

  validateSearch: scanDetailsSearchSchema,

  /* irene reads the three records before the page paints, and a refused one fails the route. */
  beforeLoad: async ({ context, params }) => ({
    appName: context.hasSbom
      ? await loadSbomScanDetails(params.sbomProjectId, params.sbomFileId)
      : undefined,
  }),

  pendingComponent: SbomScanPageSkeleton,
  component: SbomScanDetailsRouteScreen,
});
