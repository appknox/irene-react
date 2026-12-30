import { createFileRoute } from '@tanstack/react-router';

import { organizationStore } from '@irene/api/stores/organization';

import { redirectToPage } from '@/actions/redirect-to-page';
import { loadOrganizationContext } from '@/actions/setup-user-context';
import { SbomLayoutRouteScreen } from '@/features/sbom/route-screens';
import { sbomUpsellingTitle } from '@/features/sbom/utils/route-titles';

/* The SBOM pages, or what the module is for an organization that has not bought it. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom')({
  staticData: { pageTitle: sbomUpsellingTitle },

  /*
    Every guard runs before the parent's loader fills `organizationStore`, so a cold start loads the
    organization here, alone and without what `setupUserAndOrgContext` installs. This guard runs
    again on every change of a filter, when the organization is already selected and is not asked
    for: its answers leave the cache after five minutes, and a page would wait for them again.

    `hasSbom` tells the layout, the routes below and their titles whether an SBOM page is drawn, so
    they read nothing for one that is not: the server refuses an SBOM read without the feature.
  */
  beforeLoad: async ({ context }) => {
    if (!organizationStore.getState().selected) {
      await loadOrganizationContext(context.queryClient, context.session.userId);
    }

    const organization = organizationStore.getState();

    if (organization.upsellStatus().sbom) {
      redirectToPage('/dashboard/projects');
    }

    return { hasSbom: organization.features().sbom };
  },

  component: SbomLayoutRouteScreen,
});
