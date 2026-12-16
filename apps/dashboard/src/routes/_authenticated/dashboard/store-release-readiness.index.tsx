import { createFileRoute, stripSearchParams, useNavigate } from '@tanstack/react-router';

import {
  LIST_SEARCH_DEFAULTS,
  listSearchSchema,
} from '@/features/store-release-readiness/schemas/list-search';

import { akMT } from '@irene/translations/intl';
import { StoreReleaseReadinessListPage } from '@/features/store-release-readiness/pages/list-page';
import { storeReleaseReadinessCrumb } from '@/features/store-release-readiness/utils/crumbs';

/*
  The scans run for the organization, searched, filtered and paged through the
  URL. A value left at its default is dropped from the URL, as the older
  dashboard dropped it.
*/
export const Route = createFileRoute('/_authenticated/dashboard/store-release-readiness/')({
  staticData: {
    pageTitle: () => akMT('storeReleaseReadiness.title'),

    breadcrumb: storeReleaseReadinessCrumb,
  },

  validateSearch: listSearchSchema,
  search: { middlewares: [stripSearchParams(LIST_SEARCH_DEFAULTS)] },
  component: function StoreReleaseReadinessList() {
    const navigate = useNavigate();

    return (
      <StoreReleaseReadinessListPage
        search={Route.useSearch()}
        onSearchChange={(next) =>
          void navigate({ to: '/dashboard/store-release-readiness', search: next })
        }
      />
    );
  },
});
