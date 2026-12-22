import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { OrganizationServiceAccountDetailsPage } from '@/features/organization';
import { serviceAccountDetailsCrumb } from '@/features/organization/layout/crumbs';
import type { RouterPageTitleContext } from '@/router';

/*
  One service account, which the list and the create screen both lead to.

  A page of its own, outside the settings tabs, as irene routes it.
*/
export const Route = createFileRoute(
  '/_authenticated/dashboard/organization_/settings_/service-account/$serviceAccountId'
)({
  staticData: {
    pageTitle: () => akMT('serviceAccountModule.detailsPageTitle'),

    breadcrumb: (
      context: RouterPageTitleContext<'/dashboard/organization/settings/service-account/$serviceAccountId'>
    ) => serviceAccountDetailsCrumb(context.params.serviceAccountId),
  },

  component: function ServiceAccountDetails() {
    const { serviceAccountId } = Route.useParams();

    return <OrganizationServiceAccountDetailsPage serviceAccountId={Number(serviceAccountId)} />;
  },
});
