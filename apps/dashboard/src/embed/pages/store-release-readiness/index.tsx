import type { ResolveParams } from '@tanstack/react-router';

import { queryClient } from '@irene/api';
import { akMT } from '@irene/translations/intl';

import {
  policyDetailsCrumb,
  scanResultsCrumb,
  storeReleaseReadinessCrumb,
} from '@/features/store-release-readiness/utils/crumbs';

import { ensureFindingOrReturnToScan } from '@/features/store-release-readiness/utils/finding-guard';

import {
  StoreReleaseReadinessFrame,
  StoreReleaseReadinessList,
  StoreReleaseReadinessPolicyDetails,
  StoreReleaseReadinessScanResults,
} from './pages';

import { createEmbeddedScreen } from '../create-screen';

/** The address every page of the screen sits under, which is irene's own. */
const BASE_PATH = '/dashboard/store-release-readiness';

/** What the finding page's guard reads off the route: the scan and finding its address names. */
interface FindingGuardContext {
  params: ResolveParams<'/dashboard/store-release-readiness/scan-results/$scanId/findings/$findingId'>;
}

/**
 * Store Release Readiness, as a screen drawn inside the host's own routes.
 *
 * irene serves the list, each scan and each finding from a route of its own, so
 * `hostRouteOf` is the address itself: moving between them pushes, so Back
 * returns to the page it came from, and narrowing a list, which keeps the
 * pathname, replaces. The screen stays mounted through all three, so a move
 * between them draws the next page rather than putting the screen up again.
 *
 * The upsell and the redirect to projects for an organization without the
 * feature stay irene's: its parent route guards and its template mounts the
 * upsell instead of this screen.
 */
export const StoreReleaseReadiness = createEmbeddedScreen({
  basePath: BASE_PATH,
  defaultPath: BASE_PATH,
  hostRouteOf: (pathname) => pathname,
  layout: StoreReleaseReadinessFrame,

  pages: [
    {
      path: '/',
      component: StoreReleaseReadinessList,

      staticData: {
        pageTitle: () => akMT('storeReleaseReadiness.title'),
        breadcrumb: storeReleaseReadinessCrumb,
      },
    },
    {
      path: 'scan-results/$scanId',
      component: StoreReleaseReadinessScanResults,

      staticData: {
        pageTitle: () => akMT('scanResults'),
        breadcrumb: ({ params }) => scanResultsCrumb(params.scanId ?? ''),
      },
    },
    {
      /* A sibling of the scan's page rather than under it, since that page has no outlet. */
      path: 'scan-results/$scanId/findings/$findingId',
      component: StoreReleaseReadinessPolicyDetails,

      /* Read before the page draws, as irene's finding route reads it in its model hook. */
      beforeLoad: ({ params }: FindingGuardContext) =>
        ensureFindingOrReturnToScan(queryClient, params.scanId, params.findingId),

      staticData: {
        pageTitle: () => akMT('storeReleaseReadiness.policyDetails'),
        breadcrumb: ({ params }) => policyDetailsCrumb(params.scanId ?? '', params.findingId ?? ''),
      },
    },
  ],
});
