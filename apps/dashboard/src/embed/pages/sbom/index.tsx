import {
  sbomAppScansRouteCrumb,
  sbomAppScansTitle,
  sbomAppsCrumb,
  sbomAppsTitle,
  sbomComponentInventoryCrumb,
  sbomComponentInventoryTitle,
  sbomScanDetailsRouteCrumb,
  sbomScanDetailsTitle,
} from '@/features/sbom/utils/crumbs';

import { loadSbomAppName, loadSbomScanDetails } from '@/features/sbom/queries/app-name';

import {
  SbomApps,
  SbomAppScans,
  SbomComponentInventory,
  SbomComponentWait,
  SbomScanDetails,
} from './pages';

import { createEmbeddedScreen } from '../create-screen';
import { createComponentRoutes } from './component-routes';
import { handOverCrossing, type RouteCrossing } from './host-crossing';
import { MountPathContext } from './mount-path';
import { SCREEN_ADDRESSES } from './screen-addresses';
import { useHostMount } from './use-host-mount';

/**
 * The SBOM pages' declaration, as a screen drawn inside the host's own routes.
 *
 * The host serves each page from a route of its own, so `hostRouteOf` is the
 * address itself: moving between pages pushes, and narrowing a page, which
 * keeps the address, replaces. Every page's `beforeLoad` starts with
 * `handOverCrossing`, so a move between pages is the host's to make. The
 * upselling has no address of its own, so it is mounted by `sbom-upselling.tsx`.
 */
const SbomScreen = createEmbeddedScreen({
  ...SCREEN_ADDRESSES,
  defaultPath: '/dashboard/sbom/apps',
  hostRouteOf: (pathname) => pathname,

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
      path: 'component-inventory',
      component: SbomComponentInventory,
      beforeLoad: handOverCrossing,
      staticData: {
        pageTitle: sbomComponentInventoryTitle,
        breadcrumb: sbomComponentInventoryCrumb,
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
        An address below a component that has no page, for which the host draws its not-found page.
        Stepping back to it while the screen is still up matches here and draws nothing, rather than
        redirecting the reader to the apps list. The pages of `createComponentRoutes` win over this.
      */
      path: 'apps/$sbomProjectId/scans/$sbomFileId/components/$',
      beforeLoad: handOverCrossing,
    },
  ],

  extraRoutes: createComponentRoutes,
});

/** The SBOM pages, as the host mounts them. */
export function Sbom() {
  const { mountedAt, isLeaving } = useHostMount();

  return (
    <MountPathContext value={mountedAt}>
      {isLeaving ? <SbomComponentWait /> : <SbomScreen />}
    </MountPathContext>
  );
}
