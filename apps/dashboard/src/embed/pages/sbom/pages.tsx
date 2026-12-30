import {
  useChildMatches,
  useNavigate,
  useParams,
  useRouter,
  useSearch,
} from '@tanstack/react-router';

import { use, useMemo } from 'react';
import { z } from 'zod';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

import {
  SbomNavigationProvider,
  type SbomNavigation,
  type SbomTarget,
} from '@/features/sbom/contexts/navigation-context';

import {
  appsSearch,
  inventorySearch,
  readAppScansParams,
  readAppsParams,
  readInventoryParams,
  type AppScansParams,
  type AppsParams,
  type InventoryParams,
  type ScanDetailsSearch,
} from '@/features/sbom/utils/list-params';

import { hostDrawsTheWait } from '@/embed/screen-wait';
import { SbomAppScansPage } from '@/features/sbom/pages/app-scans';
import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { SbomComponentDetailsPage } from '@/features/sbom/pages/component-details';
import { SbomComponentPageSkeleton } from '@/features/sbom/pages/component-details/page-skeleton';
import { SbomComponentInsightsPage } from '@/features/sbom/pages/component-insights';
import { SbomComponentInventoryPage } from '@/features/sbom/pages/component-inventory';
import { SbomScanDetailsPage } from '@/features/sbom/pages/scan-details';
import { appScansSearchSchema } from '@/features/sbom/utils/app-scans-search-schema';
import { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';
import { sbomInsightsSearchSchema } from '@/features/sbom/utils/insights-search-schema';
import { inventorySearchSchema } from '@/features/sbom/utils/inventory-search-schema';
import { sbomPath } from '@/features/sbom/utils/paths';
import { scanDetailsSearchSchema } from '@/features/sbom/utils/scan-details-search-schema';

import { isAddressOf } from './host-crossing';
import { claimMove, writeScreenAddress } from './in-place-moves';
import { useInsightsStep } from './insights-step';
import { rememberedInventorySearch, useInventoryStep } from './inventory-step';
import { rememberedAppScansSearch, useAppScansStep, useAppsStep } from './list-step';
import { MountPathContext } from './mount-path';

/* The path segment the past analyses route is declared with; its page is only rendered under it. */
const appScansParamsSchema = z.object({ sbomProjectId: z.string() });

/* The two path segments of the scan details route. */
const scanParamsSchema = z.object({ sbomProjectId: z.string(), sbomFileId: z.string() });

/* The four path segments of the component details and insights routes. */
const componentParamsSchema = scanParamsSchema.extend({
  sbomComponentId: z.string(),
  sbomComponentParentId: z.string(),
});

/* The targets this screen has a page for; every other one is drawn by the host. */
const SCREEN_PAGES: ReadonlySet<SbomTarget['page']> = new Set([
  'apps',
  'inventory',
  'appScans',
  'scanDetails',
  'componentDetails',
  'componentInsights',
]);

/** What a page is opened narrowed to: where the reader last left it, as irene's own links do. */
function rememberedSearchOf(target: SbomTarget) {
  switch (target.page) {
    case 'inventory':
      return rememberedInventorySearch();

    case 'appScans':
      return rememberedAppScansSearch(target.projectId);

    default:
      return undefined;
  }
}

/**
 * How the embedded screen links to and opens SBOM pages.
 *
 * A page this screen holds is opened by its own router, whose `beforeLoad`
 * hands the crossing to the host where there is one (`handOverCrossing`); a move
 * about one component is claimed first, so it stays on the screen (`claimMove`).
 * The inventory and an app's past analyses open where they were last left, as
 * irene's buttons do.
 * Any other page goes to the host straight away, or, with no host to ask, the
 * document moves to the address itself.
 *
 * @returns The navigation `SbomNavigationProvider` takes.
 */
function useEmbeddedSbomNavigation(): SbomNavigation {
  const router = useRouter();
  const mountedAt = use(MountPathContext);

  return useMemo(
    () => ({
      hrefOf: (target) => router.history.createHref(sbomPath(target)),

      open: (target, opts) => {
        const path = sbomPath(target);

        if (SCREEN_PAGES.has(target.page)) {
          claimMove(path, { mountedAt, isReplace: opts?.replace ?? false });

          void router.navigate({
            to: path,
            replace: opts?.replace,
            search: rememberedSearchOf(target),
          });

          return;
        }

        if (!requestHostNavigation(path)) {
          window.location.assign(path);
        }
      },
    }),
    [router, mountedAt]
  );
}

/**
 * The apps list, routed by the screen's own router.
 *
 * The filters and page are read from the search params and written back to
 * them. Filtering keeps the pathname, so the address is replaced rather than
 * pushed and Back leaves the list instead of replaying every keystroke. The
 * host is not told, so the entry's state is made to name the address too: the
 * sidebar may ask irene for the one the entry was opened at.
 */
export function SbomApps() {
  const navigation = useEmbeddedSbomNavigation();
  const router = useRouter();
  const search = appsSearchSchema.parse(useSearch({ strict: false }));

  useAppsStep(search);

  const changeParams = (next: AppsParams) => {
    const to = sbomPath({ page: 'apps' });

    if (!isAddressOf(to)) {
      return;
    }

    const change = { to, replace: true, search: appsSearch(next) };

    writeScreenAddress(router.buildLocation(change).href, true);
    void router.navigate(change);
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppsPage params={readAppsParams(search)} onParamsChange={changeParams} />
    </SbomNavigationProvider>
  );
}

/**
 * The component inventory, routed by the screen's own router.
 *
 * The search, the type and the page are in the address. A change replaces it and
 * the host is not told, so the entry's state is made to name the address too:
 * irene writes no address that state already names, and a notification may ask it
 * for the one it opened the page at.
 */
export function SbomComponentInventory() {
  const navigation = useEmbeddedSbomNavigation();
  const router = useRouter();
  const search = inventorySearchSchema.parse(useSearch({ strict: false }));

  useInventoryStep(search);

  const changeParams = (next: InventoryParams) => {
    const to = sbomPath({ page: 'inventory' });

    if (!isAddressOf(to)) {
      return;
    }

    const change = {
      to,
      replace: true,
      /* Read back through the route's schema, which is what a typed address holds. */
      search: inventorySearchSchema.parse(inventorySearch(next)),
    };

    writeScreenAddress(router.buildLocation(change).href, true);
    void router.navigate(change);
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentInventoryPage
        params={readInventoryParams(search)}
        onParamsChange={changeParams}
      />
    </SbomNavigationProvider>
  );
}

/**
 * An app's past analyses, routed by the screen's own router.
 *
 * The page is read from the search params and written back to them. Paging
 * keeps the pathname, so the address is replaced rather than pushed.
 */
export function SbomAppScans() {
  const navigation = useEmbeddedSbomNavigation();
  const navigate = useNavigate();
  const { sbomProjectId: projectId } = appScansParamsSchema.parse(useParams({ strict: false }));
  const search = appScansSearchSchema.parse(useSearch({ strict: false }));

  useAppScansStep(projectId, search);

  const changeParams = ({ limit, offset }: Pick<AppScansParams, 'limit' | 'offset'>) => {
    const to = sbomPath({ page: 'appScans', projectId });

    if (isAddressOf(to)) {
      void navigate({ to, replace: true, search: { scan_limit: limit, scan_offset: offset } });
    }
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppScansPage
        projectId={projectId}
        params={readAppScansParams(search)}
        onParamsChange={changeParams}
      />
    </SbomNavigationProvider>
  );
}

/**
 * A scan's details, routed by the screen's own router.
 *
 * The whole view is in the address. A change keeps the pathname, so the address
 * is replaced rather than pushed.
 */
export function SbomScanDetails() {
  const navigation = useEmbeddedSbomNavigation();
  const navigate = useNavigate();
  const { sbomProjectId, sbomFileId } = scanParamsSchema.parse(useParams({ strict: false }));
  const search = useSearch({ strict: false });

  const changeSearch = (next: ScanDetailsSearch) => {
    const to = sbomPath({ page: 'scanDetails', projectId: sbomProjectId, fileId: sbomFileId });

    if (isAddressOf(to)) {
      /* Read back through the route's schema, which is what a typed address holds. */
      void navigate({ to, replace: true, search: scanDetailsSearchSchema.parse(next) });
    }
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomScanDetailsPage
        key={sbomFileId}
        projectId={sbomProjectId}
        fileId={sbomFileId}
        search={scanDetailsSearchSchema.parse(search)}
        onSearchChange={changeSearch}
      />
    </SbomNavigationProvider>
  );
}

/** Stands in for a slow component, unless the host still has its own placeholder up. */
export function SbomComponentWait() {
  return hostDrawsTheWait() ? null : <SbomComponentPageSkeleton />;
}

/**
 * A component's details, routed by the screen's own router. The tab is the child
 * route that is open, and the page is kept across a change of it.
 */
export function SbomComponentDetails() {
  const navigation = useEmbeddedSbomNavigation();

  const { sbomProjectId, sbomFileId, sbomComponentId, sbomComponentParentId } =
    componentParamsSchema.parse(useParams({ strict: false }));

  const isVulnerabilities = useChildMatches({
    select: (matches) => matches.some((match) => match.routeId.endsWith('/vulnerabilities')),
  });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentDetailsPage
        key={`${sbomComponentId}:${sbomComponentParentId}`}
        projectId={sbomProjectId}
        fileId={sbomFileId}
        componentId={sbomComponentId}
        parentId={sbomComponentParentId}
        tab={isVulnerabilities ? 'vulnerabilities' : 'overview'}
      />
    </SbomNavigationProvider>
  );
}

/**
 * A component's insights, routed by the screen's own router.
 *
 * The open vulnerability is in the address. A change keeps the pathname, so the
 * address is replaced rather than pushed and the host is not told.
 */
export function SbomComponentInsights() {
  const navigation = useEmbeddedSbomNavigation();
  const navigate = useNavigate();
  const { vuln } = sbomInsightsSearchSchema.parse(useSearch({ strict: false }));

  const { sbomProjectId, sbomFileId, sbomComponentId, sbomComponentParentId } =
    componentParamsSchema.parse(useParams({ strict: false }));

  const address = {
    projectId: sbomProjectId,
    fileId: sbomFileId,
    componentId: sbomComponentId,
    parentId: sbomComponentParentId,
  };

  useInsightsStep({ ...address, vulnerabilityId: vuln });

  const changeVulnerability = (vulnerabilityId: string) => {
    const to = sbomPath({ page: 'componentInsights', ...address });

    if (isAddressOf(to)) {
      void navigate({
        to,
        replace: true,
        resetScroll: false,
        search: { vuln: vulnerabilityId },
      });
    }
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentInsightsPage
        key={`${sbomComponentId}:${sbomComponentParentId}`}
        componentId={sbomComponentId}
        vulnerabilityId={vuln}
        onVulnerabilityChange={changeVulnerability}
      />
    </SbomNavigationProvider>
  );
}
