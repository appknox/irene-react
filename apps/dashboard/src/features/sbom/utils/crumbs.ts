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

/** The scan's step above one of its components, which returns to the Complete view. */
const completeViewCrumb = (projectId: string, fileId: string, appName?: string) => {
  const scan = sbomScanDetailsCrumb(projectId, fileId, appName);

  return { ...scan, to: `${scan.to}?tab=complete` };
};

/** The browser tab's name for a component's details. */
export const sbomComponentDetailsTitle = () =>
  `${akMT('sbomModule.componentDetails')} | ${akMT('SBOM')}`;

/**
 * A component's details, under the scan's components and vulnerabilities,
 * which it returns to with the Complete view.
 *
 * @param projectId - The SBOM project the scan is of.
 * @param fileId - The scan.
 * @param componentId - The component.
 * @param appName - The name of the app's last file.
 * @returns The step the page stands for.
 */
export const sbomComponentDetailsCrumb = (
  projectId: string,
  fileId: string,
  componentId: string,
  appName?: string
): RouteBreadcrumb => {
  return {
    title: akMT('sbomModule.componentDetails'),
    route: 'authenticated.dashboard.sbom.component-details.overview',
    to: sbomPath({
      page: 'componentDetails',
      tab: 'overview',
      projectId,
      fileId,
      componentId,
      parentId: '0',
    }),
    models: [projectId, fileId, componentId],
    routeGroup: ROUTE_GROUP,
    parentCrumb: completeViewCrumb(projectId, fileId, appName),
  };
};

/** The browser tab's name for a component's insights. */
export const sbomComponentInsightsTitle = () =>
  `${akMT('sbomModule.componentInsights.title')} | ${akMT('SBOM')}`;

/** Where a component's insights are, for the step they stand for. */
interface ComponentInsightsAddress {
  projectId: string;
  fileId: string;
  componentId: string;
  /** The parent the component was opened under, `'0'` for none. */
  parentId: string;
}

/**
 * A component's insights, under the scan's components and vulnerabilities,
 * which it returns to with the Complete view. The step names no vulnerability,
 * so it returns to the first.
 *
 * @param address - The SBOM project, the scan, the component and its parent.
 * @param appName - The name of the app's last file.
 * @returns The step the page stands for.
 */
export const sbomComponentInsightsCrumb = (
  { projectId, fileId, componentId, parentId }: ComponentInsightsAddress,
  appName?: string
): RouteBreadcrumb => ({
  title: akMT('sbomModule.componentInsights.title'),
  route: 'authenticated.dashboard.sbom.component-insights',
  to: sbomPath({ page: 'componentInsights', projectId, fileId, componentId, parentId }),
  models: [projectId, fileId, componentId, parentId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: completeViewCrumb(projectId, fileId, appName),
});

/** The browser tab's name for the component inventory. */
export const sbomComponentInventoryTitle = () =>
  `${akMT('sbomModule.componentInventory.title')} | ${akMT('SBOM')}`;

/**
 * The components of every app, under the list of apps. irene's controller calls
 * the step above "Component Search", but its trail draws the apps route's own.
 *
 * @returns The step the page stands for.
 */
export const sbomComponentInventoryCrumb = (): RouteBreadcrumb => ({
  title: akMT('sbomModule.allComponents'),
  route: 'authenticated.dashboard.sbom.component-inventory',
  to: sbomPath({ page: 'inventory' }),
  routeGroup: ROUTE_GROUP,
  parentCrumb: sbomAppsCrumb(),
});

/** A text a route's `beforeLoad` or loader put under a key, if it did. */
const contextValue = (context: unknown, key: string) => {
  const value =
    typeof context === 'object' && context !== null ? Reflect.get(context, key) : undefined;

  return typeof value === 'string' ? value : undefined;
};

/** The component details route's own step, from the records its loader read. */
export const sbomComponentDetailsRouteCrumb = ({ params, loaderData }: RouteCrumbContext) =>
  sbomComponentDetailsCrumb(
    contextValue(loaderData, 'recordProjectId') ?? params.sbomProjectId,
    contextValue(loaderData, 'recordFileId') ?? params.sbomFileId,
    params.sbomComponentId,
    contextValue(loaderData, 'appName')
  );

/** The component insights route's own step, from the records its loader read. */
export const sbomComponentInsightsRouteCrumb = ({ params, loaderData }: RouteCrumbContext) =>
  sbomComponentInsightsCrumb(
    {
      projectId: contextValue(loaderData, 'recordProjectId') ?? params.sbomProjectId,
      fileId: contextValue(loaderData, 'recordFileId') ?? params.sbomFileId,
      componentId: params.sbomComponentId,
      parentId: params.sbomComponentParentId,
    },
    contextValue(loaderData, 'appName')
  );

/** The past analyses route's own step, from the project in its path and the name its `beforeLoad` loaded. */
export const sbomAppScansRouteCrumb = ({ params, context }: RouteCrumbContext) =>
  sbomAppScansCrumb(params.sbomProjectId, contextValue(context, 'appName'));

/** The scan details route's own step, from its path and the name its `beforeLoad` loaded. */
export const sbomScanDetailsRouteCrumb = ({ params, context }: RouteCrumbContext) =>
  sbomScanDetailsCrumb(params.sbomProjectId, params.sbomFileId, contextValue(context, 'appName'));

/*
  Registered so a step the host recorded under one of these route names reads back as
  this page. A record's page is declared only for a step that names its record.
*/
registerCrumbs(([projectId, fileId, componentId, parentId]) => [
  sbomAppsCrumb(),
  sbomComponentInventoryCrumb(),
  ...(projectId ? [sbomAppScansCrumb(projectId)] : []),
  ...(projectId && fileId ? [sbomScanDetailsCrumb(projectId, fileId)] : []),
  ...(projectId && fileId && componentId
    ? [sbomComponentDetailsCrumb(projectId, fileId, componentId)]
    : []),
  ...(projectId && fileId && componentId && parentId
    ? [sbomComponentInsightsCrumb({ projectId, fileId, componentId, parentId })]
    : []),
]);
