import { useNavigate, useRouter, useSearch } from '@tanstack/react-router';
import { useMemo } from 'react';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';

import {
  SbomNavigationProvider,
  type SbomNavigation,
} from '@/features/sbom/contexts/navigation-context';

import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';
import { appsSearch, readAppsParams, type AppsParams } from '@/features/sbom/utils/list-params';
import { sbomPath } from '@/features/sbom/utils/paths';

/**
 * How the embedded screen links to and opens SBOM pages.
 *
 * The apps list is the only page this screen holds so far, so opening it moves
 * the screen's own router. Every other page is still irene's: it is handed to
 * the host, which transitions to its own route for it and so keeps Back
 * returning to the list. Where no host handed in a way to ask, the document
 * moves to the address itself.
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
