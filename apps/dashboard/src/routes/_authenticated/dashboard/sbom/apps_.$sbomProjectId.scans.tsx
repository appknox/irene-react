import { createFileRoute } from '@tanstack/react-router';

import { loadSbomAppName } from '@/features/sbom/queries/app-name';
import { SbomAppScansRouteScreen } from '@/features/sbom/route-screens';
import { appScansSearchSchema } from '@/features/sbom/utils/app-scans-search-schema';
import { sbomAppScansRouteCrumb, sbomAppScansTitle } from '@/features/sbom/utils/crumbs';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* The past analyses of one app, paged through the address. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans')({
  staticData: {
    pageTitle: sbomRouteTitle(sbomAppScansTitle),
    breadcrumb: sbomAppScansRouteCrumb,
  },

  validateSearch: appScansSearchSchema,

  /* The trail names the app by its last file, so the name is read before the page paints. */
  beforeLoad: async ({ context, params }) => ({
    appName: context.hasSbom ? await loadSbomAppName(params.sbomProjectId) : undefined,
  }),

  component: SbomAppScansRouteScreen,
});
