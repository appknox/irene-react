import { useNavigate, useSearch } from '@tanstack/react-router';

import { SbomNavigationProvider } from '@/features/sbom/contexts/navigation-context';
import { useRouterSbomNavigation } from '@/features/sbom/hooks/use-router-sbom-navigation';
import { SbomAppsPage } from '@/features/sbom/pages/apps';
import { appsSearch, readAppsParams, type AppsParams } from '@/features/sbom/utils/list-params';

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
