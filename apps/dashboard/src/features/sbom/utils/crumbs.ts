import { akMT } from '@irene/translations/intl';
import { registerCrumbs } from '@irene/ui/ak-route-breadcrumbs/helpers';
import type { RouteBreadcrumb } from '@irene/ui/ak-route-breadcrumbs';

/** The part of the product the SBOM pages belong to. A trail does not carry across from another. */
const ROUTE_GROUP = 'sbom';

/** The browser tab's name for the apps list, which carries the whole title. */
export const sbomAppsTitle = () => `${akMT('apps').trim()} | ${akMT('SBOM')}`;

/**
 * The list of apps, which is the top of the SBOM pages: landing on it starts
 * the trail again.
 *
 * @returns The step the list stands for.
 */
export const sbomAppsCrumb = (): RouteBreadcrumb => ({
  title: akMT('sbomModule.scaBreadcrumbTitle'),
  route: 'authenticated.dashboard.sbom.apps',
  to: '/dashboard/sbom/apps',
  routeGroup: ROUTE_GROUP,
  isRootCrumb: true,
});

/* Registered so a step the host recorded under this route name reads back as this page. */
registerCrumbs(() => [sbomAppsCrumb()]);
