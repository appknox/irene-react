import { sbomAppsCrumb, sbomAppsTitle } from '@/features/sbom/utils/crumbs';

import { createEmbeddedScreen } from '../create-screen';
import { SbomApps } from './pages';

/**
 * The SBOM pages, as a screen drawn inside the host's own routes.
 *
 * The host serves each page from a route of its own, so `hostRouteOf` is the
 * address itself: moving between pages pushes, and narrowing the apps list,
 * which keeps the address, replaces. Only the apps list is here so far; the
 * rest join as they are migrated.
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
  ],
});
