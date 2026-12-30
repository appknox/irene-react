import { useRouter } from '@tanstack/react-router';
import { useMemo } from 'react';

import { sbomPath } from '@/features/sbom/utils/paths';
import type { SbomNavigation } from '@/features/sbom/contexts/navigation-context';

/**
 * How the standalone routes link to and open SBOM pages: through this app's
 * router, by path.
 *
 * @returns The navigation `SbomNavigationProvider` takes.
 */
export function useRouterSbomNavigation(): SbomNavigation {
  const router = useRouter();

  return useMemo(
    () => ({
      hrefOf: (target) => router.history.createHref(sbomPath(target)),

      open: (target, opts) => {
        const path = sbomPath(target);

        if (opts?.replace) {
          router.history.replace(path);
        } else {
          router.history.push(path);
        }
      },
    }),
    [router]
  );
}
