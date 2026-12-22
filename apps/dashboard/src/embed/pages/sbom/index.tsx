import {
  sbomAppScansRouteCrumb,
  sbomAppScansTitle,
  sbomAppsCrumb,
  sbomAppsTitle,
} from '@/features/sbom/utils/crumbs';

import { loadSbomAppName } from '@/features/sbom/queries/app-name';

import { createEmbeddedScreen } from '../create-screen';
import { SbomApps, SbomAppScans } from './pages';

/**
 * The SBOM pages, as a screen drawn inside the host's own routes.
 *
 * The host serves each page from a route of its own, so `hostRouteOf` is the
 * address itself: moving between pages pushes, and narrowing the apps list,
 * which keeps the address, replaces. The apps list and an app's past analyses
 * are here so far; the rest join as they are migrated.
 */
export const Sbom = createEmbeddedScreen({
  basePath: '/dashboard/sbom',
  defaultPath: '/dashboard/sbom/apps',
  hostRouteOf: (pathname) => pathname,

  pages: [
    {
      path: 'apps',
      component: SbomApps,
      staticData: {
        pageTitle: sbomAppsTitle,
        breadcrumb: sbomAppsCrumb,
      },
    },
    {
      path: 'apps/$sbomProjectId/scans',
      component: SbomAppScans,

      /* The trail names the app by its last file, so the name is read before the page paints. */
      beforeLoad: async ({ params }: { params: { sbomProjectId: string } }) => ({
        appName: await loadSbomAppName(params.sbomProjectId),
      }),

      staticData: {
        pageTitle: sbomAppScansTitle,
        breadcrumb: sbomAppScansRouteCrumb,
      },
    },
  ],
});
