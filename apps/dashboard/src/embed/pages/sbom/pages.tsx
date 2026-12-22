import { useNavigate, useParams, useRouter, useSearch } from '@tanstack/react-router';
import { useMemo } from 'react';
import { z } from 'zod';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

import {
  SbomNavigationProvider,
  type SbomNavigation,
} from '@/features/sbom/contexts/navigation-context';

import {
  appsSearch,
  readAppScansParams,
  readAppsParams,
  type AppScansParams,
  type AppsParams,
} from '@/features/sbom/utils/list-params';

import { SbomAppScansPage } from '@/features/sbom/pages/app-scans';
import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { appScansSearchSchema } from '@/features/sbom/utils/app-scans-search-schema';
import { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';
import { sbomPath } from '@/features/sbom/utils/paths';

/* The path segment the past analyses route is declared with; its page is only rendered under it. */
const appScansParamsSchema = z.object({ sbomProjectId: z.string() });

/**
 * How the embedded screen links to and opens SBOM pages.
 *
 * Opening the apps list moves the screen's own router. Every other page,
 * past analyses included, is handed to the host, which transitions to its own
 * route for it: irene's router and trail stay right while scan details is
 * Ember, and Back returns to the page it was opened from. The past analyses
 * route mounts this same screen. Where no host handed in a way to ask, the
 * document moves to the address itself.
 *
 * @returns The navigation `SbomNavigationProvider` takes.
 */
function useEmbeddedSbomNavigation(): SbomNavigation {
  const router = useRouter();

  return useMemo(
    () => ({
      hrefOf: (target) => router.history.createHref(sbomPath(target)),

      open: (target, opts) => {
        const path = sbomPath(target);

        if (target.page === 'apps') {
          void router.navigate({ to: path, replace: opts?.replace });

          return;
        }

        if (!requestHostNavigation(path)) {
          window.location.assign(path);
        }
      },
    }),
    [router]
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
