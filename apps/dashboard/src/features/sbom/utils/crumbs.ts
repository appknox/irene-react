import { akMT } from '@irene/translations/intl';
import { registerCrumbs } from '@irene/ui/ak-route-breadcrumbs/helpers';
import { sbomPath } from '@/features/sbom/utils/paths';
import type { RouteBreadcrumb, RouteCrumbContext } from '@irene/ui/ak-route-breadcrumbs';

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

/** The browser tab's name for an app's past analyses. */
export const sbomAppScansTitle = () => `${akMT('sbomModule.appScansPageTitle')} | ${akMT('SBOM')}`;

/**
 * An app's past analyses, named by the app's last file, under the list of apps.
 *
 * @param projectId - The SBOM project the page is of.
 * @param appName - The name of the app's last file. Without one the title reads `(undefined)`, as irene's does.
 * @returns The step the page stands for.
 */
export const sbomAppScansCrumb = (projectId: string, appName?: string): RouteBreadcrumb => ({
  title: `${akMT('sbomModule.pastSbomAnalyses')} (${appName})`,

  route: 'authenticated.dashboard.sbom.app-scans',
  to: sbomPath({ page: 'appScans', projectId }),
  models: [projectId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: sbomAppsCrumb(),
});

/** The browser tab's name for a scan's details. */
export const sbomScanDetailsTitle = () => `${akMT('scanDetails')} | ${akMT('SBOM')}`;

/**
 * A scan's components and vulnerabilities, named by the app's last file, under the list of apps.
 *
 * @param projectId - The SBOM project the scan is of.
 * @param fileId - The scan.
 * @param appName - The name of the app's last file. Without one the title reads `(undefined)`, as irene's does.
 * @returns The step the page stands for.
 */
export const sbomScanDetailsCrumb = (
  projectId: string,
  fileId: string,
  appName?: string
): RouteBreadcrumb => ({
  title: `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${appName})`,
  route: 'authenticated.dashboard.sbom.scan-details',
  to: sbomPath({ page: 'scanDetails', projectId, fileId }),
  models: [projectId, fileId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: sbomAppsCrumb(),
});

/** The name a route's `beforeLoad` put in its context, if it did. */
const appNameOf = (context: unknown) =>
  typeof context === 'object' &&
  context !== null &&
  'appName' in context &&
  typeof context.appName === 'string'
    ? context.appName
    : undefined;

/** The past analyses route's own step, from the project in its path and the name its `beforeLoad` loaded. */
export const sbomAppScansRouteCrumb = ({ params, context }: RouteCrumbContext) =>
  sbomAppScansCrumb(params.sbomProjectId, appNameOf(context));

/** The scan details route's own step, from its path and the name its `beforeLoad` loaded. */
export const sbomScanDetailsRouteCrumb = ({ params, context }: RouteCrumbContext) =>
  sbomScanDetailsCrumb(params.sbomProjectId, params.sbomFileId, appNameOf(context));

/*
  Registered so a step the host recorded under one of these route names reads back as
  this page. A record's page is declared only for a step that names its record.
*/
registerCrumbs(([projectId, fileId]) => [
  sbomAppsCrumb(),
  ...(projectId ? [sbomAppScansCrumb(projectId)] : []),
  ...(projectId && fileId ? [sbomScanDetailsCrumb(projectId, fileId)] : []),
]);
