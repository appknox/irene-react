import { useState } from 'react';

import {
  sbomAppScansRouteCrumb,
  sbomAppScansTitle,
  sbomAppsCrumb,
  sbomAppsTitle,
  sbomScanDetailsRouteCrumb,
  sbomScanDetailsTitle,
} from '@/features/sbom/utils/crumbs';

import { loadSbomAppName, loadSbomScanDetails } from '@/features/sbom/queries/app-name';

import { createEmbeddedScreen } from '../create-screen';
import { createComponentRoutes } from './component-routes';
import { handOverCrossing, type RouteCrossing } from './host-crossing';
import { MountPathContext } from './mount-path';
import { SbomApps, SbomAppScans, SbomScanDetails } from './pages';

/**
 * The SBOM pages' declaration, as a screen drawn inside the host's own routes.
 *
 * The host serves each page from a route of its own, so `hostRouteOf` is the
 * address itself: moving between pages pushes, and narrowing a page, which
 * keeps the address, replaces. Every page's `beforeLoad` starts with
 * `handOverCrossing`, so a move between pages is the host's to make. The apps
 * list, past analyses, scan details and component details are here; the rest are
 * still the host's.
 */
const SbomScreen = createEmbeddedScreen({
  basePath: '/dashboard/sbom',
  defaultPath: '/dashboard/sbom/apps',
  hostRouteOf: (pathname) => pathname,

  /* The component inventory is the host's, so Back and Forward to it are left to the host. */
  handedOverPaths: ['/dashboard/sbom/component-inventory'],

  pages: [
    {
      path: 'apps',
      component: SbomApps,
      beforeLoad: handOverCrossing,
      staticData: {
        pageTitle: sbomAppsTitle,
        breadcrumb: sbomAppsCrumb,
      },
    },
    {
      path: 'apps/$sbomProjectId/scans',
      component: SbomAppScans,

      /* The trail names the app by its last file, so the name is read before the page paints. */
      beforeLoad: async (route: RouteCrossing & { params: { sbomProjectId: string } }) => {
        await handOverCrossing(route);

        return { appName: await loadSbomAppName(route.params.sbomProjectId) };
      },

      staticData: {
        pageTitle: sbomAppScansTitle,
        breadcrumb: sbomAppScansRouteCrumb,
      },
    },
    {
      path: 'apps/$sbomProjectId/scans/$sbomFileId',
      component: SbomScanDetails,

      /* irene reads the three records before the page paints, and a refused one fails the route. */
      beforeLoad: async (
        route: RouteCrossing & { params: { sbomProjectId: string; sbomFileId: string } }
      ) => {
        await handOverCrossing(route);

        const { sbomProjectId, sbomFileId } = route.params;

        return { appName: await loadSbomScanDetails(sbomProjectId, sbomFileId) };
      },

      staticData: {
        pageTitle: sbomScanDetailsTitle,
        breadcrumb: sbomScanDetailsRouteCrumb,
      },
    },
    {
      /*
        The host's insights, the one page under a component it still draws. Stepping back to it
        while the screen is still up matches here and draws nothing, rather than redirecting the
        reader to the apps list. Component details win over this: see `createComponentRoutes`.
      */
      path: 'apps/$sbomProjectId/scans/$sbomFileId/components/$',
      beforeLoad: handOverCrossing,
    },
  ],

  extraRoutes: createComponentRoutes,
});

/** The SBOM pages, as the host mounts them. */
export function Sbom() {
  const [mountedAt] = useState(() => window.location.pathname);

  return (
    <MountPathContext value={mountedAt}>
      <SbomScreen />
    </MountPathContext>
  );
}
