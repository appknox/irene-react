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
  readAppScansParams,
  readAppsParams,
  type AppScansParams,
  type AppsParams,
  type ScanDetailsSearch,
} from '@/features/sbom/utils/list-params';

import { hostDrawsTheWait } from '@/embed/screen-wait';
import { SbomAppScansPage } from '@/features/sbom/pages/app-scans';
import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { SbomComponentDetailsPage } from '@/features/sbom/pages/component-details';
import { SbomComponentPageSkeleton } from '@/features/sbom/pages/component-details/page-skeleton';
import { SbomComponentInsightsPage } from '@/features/sbom/pages/component-insights';
import { SbomScanDetailsPage } from '@/features/sbom/pages/scan-details';
import { appScansSearchSchema } from '@/features/sbom/utils/app-scans-search-schema';
import { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';
import { sbomInsightsSearchSchema } from '@/features/sbom/utils/insights-search-schema';
import { sbomPath } from '@/features/sbom/utils/paths';
import { scanDetailsSearchSchema } from '@/features/sbom/utils/scan-details-search-schema';

import { claimMove } from './in-place-moves';
import { useInsightsStep } from './insights-step';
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
  'appScans',
  'scanDetails',
  'componentDetails',
  'componentInsights',
]);

/**
 * How the embedded screen links to and opens SBOM pages.
 *
 * A page this screen holds is opened by its own router, whose `beforeLoad`
 * hands the crossing to the host where there is one (`handOverCrossing`); a move
 * about one component is claimed first, so it stays on the screen (`claimMove`).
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

          void router.navigate({ to: path, replace: opts?.replace });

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
 * pushed and Back leaves the list instead of replaying every keystroke.
 */
export function SbomApps() {
  const navigation = useEmbeddedSbomNavigation();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });

  const changeParams = (next: AppsParams) =>
    void navigate({ to: '/dashboard/sbom/apps', replace: true, search: appsSearch(next) });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppsPage
        params={readAppsParams(appsSearchSchema.parse(search))}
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
  const search = useSearch({ strict: false });

  const changeParams = ({ limit, offset }: Pick<AppScansParams, 'limit' | 'offset'>) =>
    void navigate({
      to: sbomPath({ page: 'appScans', projectId }),
      replace: true,
      search: { scan_limit: limit, scan_offset: offset },
    });

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomAppScansPage
        projectId={projectId}
        params={readAppScansParams(appScansSearchSchema.parse(search))}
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

  const changeSearch = (next: ScanDetailsSearch) =>
    void navigate({
      to: sbomPath({ page: 'scanDetails', projectId: sbomProjectId, fileId: sbomFileId }),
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

  return (
    <SbomNavigationProvider value={navigation}>
      <SbomComponentInsightsPage
        key={`${sbomComponentId}:${sbomComponentParentId}`}
        {...address}
        vulnerabilityId={vuln}
        onVulnerabilityChange={(vulnerabilityId) =>
          void navigate({
            to: sbomPath({ page: 'componentInsights', ...address }),
            replace: true,
            resetScroll: false,
            search: { vuln: vulnerabilityId },
          })
        }
      />
    </SbomNavigationProvider>
  );
}
