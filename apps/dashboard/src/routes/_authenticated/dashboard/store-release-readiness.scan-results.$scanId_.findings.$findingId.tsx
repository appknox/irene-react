import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { StoreReleaseReadinessPolicyDetailsPage } from '@/features/store-release-readiness/pages/policy-details-page';
import { policyDetailsCrumb } from '@/features/store-release-readiness/utils/crumbs';
import { ensureFindingOrReturnToScan } from '@/features/store-release-readiness/utils/finding-guard';

/*
  One finding of a scan. It sits beside the scan's page rather than inside it,
  since the scan's page has no outlet for it.
*/
export const Route = createFileRoute(
  '/_authenticated/dashboard/store-release-readiness/scan-results/$scanId_/findings/$findingId'
)({
  staticData: {
    pageTitle: () => akMT('storeReleaseReadiness.policyDetails'),

    breadcrumb: ({ params }) => policyDetailsCrumb(params.scanId, params.findingId),
  },

  /* A finding that no longer exists sends the reader back to its scan. */
  loader: ({ context, params }) =>
    ensureFindingOrReturnToScan(context.queryClient, params.scanId, params.findingId),

  component: function StoreReleaseReadinessPolicyDetails() {
    const { scanId, findingId } = Route.useParams();

    return <StoreReleaseReadinessPolicyDetailsPage scanId={scanId} findingId={findingId} />;
  },
});
