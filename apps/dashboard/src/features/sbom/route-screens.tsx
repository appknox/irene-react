import {
  Outlet,
  useChildMatches,
  useNavigate,
  useParams,
  useRouteContext,
  useSearch,
} from '@tanstack/react-router';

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

import { SbomNavigationProvider } from '@/features/sbom/contexts/navigation-context';
import { useRouterSbomNavigation } from '@/features/sbom/hooks/use-router-sbom-navigation';
import { SbomAppScansPage } from '@/features/sbom/pages/app-scans';
import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { SbomComponentDetailsPage } from '@/features/sbom/pages/component-details';
import { SbomComponentInsightsPage } from '@/features/sbom/pages/component-insights';
import { SbomComponentInventoryPage } from '@/features/sbom/pages/component-inventory';
import { SbomScanDetailsPage } from '@/features/sbom/pages/scan-details';
import { SbomUpsellingPage } from '@/features/sbom/pages/upselling';
import { inventorySearchSchema } from '@/features/sbom/utils/inventory-search-schema';
import { scanDetailsSearchSchema } from '@/features/sbom/utils/scan-details-search-schema';

const LAYOUT_ROUTE = '/_authenticated/dashboard/sbom';
const APP_SCANS_ROUTE = '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans';
const SCAN_ROUTE = '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId';

const COMPONENT_ROUTE =
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId';

const INSIGHTS_ROUTE =
  '/_authenticated/dashboard/sbom/apps_/$sbomProjectId/scans_/$sbomFileId_/components/$sbomComponentId/$sbomComponentParentId_/insights';

/**
 * What this app's own SBOM routes draw: the open page, or the upselling in place of all of them
 * for an organization without the feature.
 *
 * The answer is the route guard's and not the store's, which signing out empties while the page is
 * still up.
 */
export function SbomLayoutRouteScreen() {
  const { hasSbom } = useRouteContext({ from: LAYOUT_ROUTE });

  return hasSbom ? <Outlet /> : <SbomUpsellingPage />;
}

/**
 * The apps list as this app's own route draws it.
 *
 * The address holds what the list is narrowed to, so a reload or a shared link
 * opens the same page of the same filtered list. A change replaces the entry
 * rather than adding one, so the back button leaves the page instead of
 * walking back through every keystroke.
 */
export function SbomAppsRouteScreen() {
  const navigation = useRouterSbomNavigation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/_authenticated/dashboard/sbom/apps' });

  const changeParams = (next: AppsParams) =>
    void navigate({ to: '/dashboard/sbom/apps', replace: true, search: appsSearch(next) });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppsPage params={readAppsParams(search)} onParamsChange={changeParams} />
    </SbomNavigationProvider>
  );
}

/**
 * An app's past analyses as this app's own route draws them.
 *
 * The page is in the address, so a reload or a shared link opens the same
 * page. A page change replaces the entry rather than adding one.
 */
export function SbomAppScansRouteScreen() {
  const navigation = useRouterSbomNavigation();
  const navigate = useNavigate();
  const { sbomProjectId } = useParams({ from: APP_SCANS_ROUTE });
  const search = useSearch({ from: APP_SCANS_ROUTE });

  const changeParams = ({ limit, offset }: Pick<AppScansParams, 'limit' | 'offset'>) =>
    void navigate({
      to: '/dashboard/sbom/apps/$sbomProjectId/scans',
      params: { sbomProjectId },
      replace: true,
      search: { scan_limit: limit, scan_offset: offset },
    });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppScansPage
        projectId={sbomProjectId}
        params={readAppScansParams(search)}
        onParamsChange={changeParams}
      />
    </SbomNavigationProvider>
  );
}

/**
 * A scan's details as this app's own route draws them.
 *
 * The whole view is in the address, so a reload or a shared link opens the same
 * one. A change replaces the entry rather than adding one.
 */
export function SbomScanDetailsRouteScreen() {
  const navigation = useRouterSbomNavigation();
  const navigate = useNavigate();
  const { sbomProjectId, sbomFileId } = useParams({ from: SCAN_ROUTE });
  const search = useSearch({ from: SCAN_ROUTE });

  const changeSearch = (next: ScanDetailsSearch) =>
    void navigate({
      to: '/dashboard/sbom/apps/$sbomProjectId/scans/$sbomFileId',
      params: { sbomProjectId, sbomFileId },
      replace: true,
      /* Read back through the route's schema, which is what a typed address holds. */
      search: scanDetailsSearchSchema.parse(next),
    });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomScanDetailsPage
        key={sbomFileId}
        projectId={sbomProjectId}
        fileId={sbomFileId}
        search={search}
        onSearchChange={changeSearch}
      />
    </SbomNavigationProvider>
  );
}

/**
 * A component's details as this app's own routes draw them. The tab is the
 * child route that is open, and the page is kept across a change of it.
 */
export function SbomComponentDetailsRouteScreen() {
  const navigation = useRouterSbomNavigation();

  const { sbomProjectId, sbomFileId, sbomComponentId, sbomComponentParentId } = useParams({
    from: COMPONENT_ROUTE,
  });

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
 * A component's insights as this app's own route draws them.
 *
 * The open vulnerability is in the address, so a reload or a shared link opens
 * the same one. A change replaces the entry rather than adding one.
 */
export function SbomComponentInsightsRouteScreen() {
  const navigation = useRouterSbomNavigation();
  const { vuln } = useSearch({ from: INSIGHTS_ROUTE });

  const { sbomProjectId, sbomFileId, sbomComponentId, sbomComponentParentId } = useParams({
    from: INSIGHTS_ROUTE,
  });

  const address = {
    projectId: sbomProjectId,
    fileId: sbomFileId,
    componentId: sbomComponentId,
    parentId: sbomComponentParentId,
  };

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentInsightsPage
        key={`${sbomComponentId}:${sbomComponentParentId}`}
        componentId={sbomComponentId}
        vulnerabilityId={vuln}
        onVulnerabilityChange={(vulnerabilityId) =>
          navigation.open(
            { page: 'componentInsights', ...address, vulnerabilityId },
            { replace: true }
          )
        }
      />
    </SbomNavigationProvider>
  );
}

/**
 * The component inventory as this app's own route draws it.
 *
 * The search, the type and the page are in the address, so a reload or a shared
 * link opens the same list. A change replaces the entry rather than adding one.
 */
export function SbomComponentInventoryRouteScreen() {
  const navigation = useRouterSbomNavigation();
  const navigate = useNavigate();
  const search = useSearch({ from: '/_authenticated/dashboard/sbom/component-inventory' });

  const changeParams = (next: InventoryParams) =>
    void navigate({
      to: '/dashboard/sbom/component-inventory',
      replace: true,
      /* Read back through the route's schema, which is what a typed address holds. */
      search: inventorySearchSchema.parse(inventorySearch(next)),
    });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentInventoryPage
        params={readInventoryParams(search)}
        onParamsChange={changeParams}
      />
    </SbomNavigationProvider>
  );
}
