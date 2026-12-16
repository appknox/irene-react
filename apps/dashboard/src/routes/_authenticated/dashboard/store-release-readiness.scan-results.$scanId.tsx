import { createFileRoute, stripSearchParams, useNavigate } from '@tanstack/react-router';

import {
  SCAN_RESULTS_SEARCH_DEFAULTS,
  scanResultsSearchSchema,
} from '@/features/store-release-readiness/schemas/scan-results-search';

import { akMT } from '@irene/translations/intl';
import { StoreReleaseReadinessScanResultsPage } from '@/features/store-release-readiness/pages/scan-results-page';
import { scanResultsCrumb } from '@/features/store-release-readiness/utils/crumbs';

/*
  One scan's results, its assessment narrowed by outcome and category through
  the URL. A filter left showing everything is dropped from the URL.
*/
export const Route = createFileRoute(
  '/_authenticated/dashboard/store-release-readiness/scan-results/$scanId'
)({
  staticData: {
    pageTitle: () => akMT('scanResults'),

    breadcrumb: ({ params }) => scanResultsCrumb(params.scanId),
  },

  validateSearch: scanResultsSearchSchema,
  search: { middlewares: [stripSearchParams(SCAN_RESULTS_SEARCH_DEFAULTS)] },
  component: function StoreReleaseReadinessScanResults() {
    const navigate = useNavigate();
    const { scanId } = Route.useParams();

    return (
      <StoreReleaseReadinessScanResultsPage
        scanId={scanId}
        search={Route.useSearch()}
        onSearchChange={(next) =>
          void navigate({
            to: '/dashboard/store-release-readiness/scan-results/$scanId',
            params: { scanId },
            search: next,
          })
        }
      />
    );
  },
});
