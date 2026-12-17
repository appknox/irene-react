import { akMT } from '@irene/translations/intl';
import { registerCrumbs } from '@irene/ui/ak-route-breadcrumbs/helpers';
import type { RouteBreadcrumb } from '@irene/ui/ak-route-breadcrumbs';

/*
  What the Store Release Readiness pages are called in the trail above them, and
  how the trail runs from one to the next. Each step carries the host's own name
  for the page, so a trail recorded by either app reads the same here.
*/

/** The part of the product these pages belong to. A trail does not carry across from another. */
const ROUTE_GROUP = 'store-release-readiness';

/**
 * The list of scans, which is the top of this part of the product: landing on
 * it starts the trail again.
 *
 * @returns The step the list stands for.
 */
export const storeReleaseReadinessCrumb = (): RouteBreadcrumb => ({
  title: akMT('storeReleaseReadiness.title'),
  route: 'authenticated.dashboard.store-release-readiness.index',
  to: '/dashboard/store-release-readiness',
  routeGroup: ROUTE_GROUP,
  isRootCrumb: true,
});

/**
 * One scan's results, which sit under the list of scans.
 *
 * @param scanId - The scan the page shows.
 * @returns The step the page stands for.
 */
export const scanResultsCrumb = (scanId: string): RouteBreadcrumb => ({
  title: akMT('scanResults'),
  route: 'authenticated.dashboard.store-release-readiness.scan-results',
  to: `/dashboard/store-release-readiness/scan-results/${scanId}`,
  models: [scanId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: storeReleaseReadinessCrumb(),
});

/**
 * One finding of a scan, which sits under that scan's results.
 *
 * @param scanId - The scan the finding belongs to.
 * @param findingId - The finding the page shows.
 * @returns The step the page stands for.
 */
export const policyDetailsCrumb = (scanId: string, findingId: string): RouteBreadcrumb => ({
  title: akMT('storeReleaseReadiness.policyDetails'),
  route: 'authenticated.dashboard.store-release-readiness.finding',
  to: `/dashboard/store-release-readiness/scan-results/${scanId}/findings/${findingId}`,
  models: [scanId, findingId],
  routeGroup: ROUTE_GROUP,
  parentCrumb: scanResultsCrumb(scanId),
});

/*
  Registered so a step the host recorded under one of these route names reads back as
  this page. The host records a scan's or a finding's step with its record and no address,
  so each is declared for the record the step names, and only where it names one.
*/
registerCrumbs(([scanId, findingId]) => [
  storeReleaseReadinessCrumb(),
  ...(scanId === undefined ? [] : [scanResultsCrumb(scanId)]),
  ...(scanId === undefined || findingId === undefined
    ? []
    : [policyDetailsCrumb(scanId, findingId)]),
]);
