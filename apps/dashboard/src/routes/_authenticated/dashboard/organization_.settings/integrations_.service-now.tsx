import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { OrganizationServiceNowPage } from '@/features/organization';
import { serviceNowCrumb } from '@/features/organization/layout/crumbs';

/*
  The screen a ServiceNow instance is connected on.

  It sits under the settings, so the name header and the row of tabs stay above
  it, which is where irene's router puts this route too. The trailing underscore
  on `integrations` keeps the URL under that tab without drawing the tab's own
  page behind this one.
*/
export const Route = createFileRoute(
  '/_authenticated/dashboard/organization_/settings/integrations_/service-now'
)({
  staticData: {
    pageTitle: () => akMT('serviceNow.newTitle'),

    breadcrumb: serviceNowCrumb,
  },

  component: OrganizationServiceNowPage,
});
