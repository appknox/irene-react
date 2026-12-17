import { createFileRoute } from '@tanstack/react-router';

import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';

import { redirectToPage } from '@/actions/redirect-to-page';
import { setupUserAndOrgContext } from '@/actions/setup-user-context';
import { StoreReleaseReadinessLayout } from '@/features/store-release-readiness/components/layout';

/* The pages under it, or what the feature is for an organization that has not bought it. */
export const Route = createFileRoute('/_authenticated/dashboard/store-release-readiness')({
  staticData: { pageTitle: () => akMT('storeReleaseReadiness.title') },

  /*
    An organization that lacks the feature and is not shown the upsell has
    nothing to see here, so it is sent to its projects. The decision reads
    `organizationStore`, which the parent's loader fills only after every guard
    has run, so the context is awaited here; the queries behind it are cached.
  */
  beforeLoad: async ({ context }) => {
    await setupUserAndOrgContext(context.queryClient, context.session.userId);

    if (organizationStore.getState().upsellStatus().storeReleaseReadiness) {
      redirectToPage('/dashboard/projects');
    }
  },

  component: StoreReleaseReadinessLayout,
});
