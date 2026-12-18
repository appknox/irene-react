import { createFileRoute, redirect } from '@tanstack/react-router';

import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';
import { setupUserAndOrgContext } from '@/actions/setup-user-context';
import { HomePage } from '@/features/dashboard/pages/home';

export const Route = createFileRoute('/_authenticated/dashboard_/home')({
  staticData: { pageTitle: () => akMT('home') },

  /*
    The page shows one card per product the account may open, and every account
    has Appknox. An account entitled to none of StoreKnox, RASP and the security
    dashboard is sent into `/dashboard/projects` rather than shown the page,
    since those three are what the guard reads for a second product.

    `setupUserAndOrgContext` is awaited here rather than left to the parent's
    loader, which runs after every guard: the decision reads `organizationStore`,
    and the loader is what fills it. The queries behind it are cached, so the
    parent's own call costs nothing.
  */
  beforeLoad: async ({ context }) => {
    await setupUserAndOrgContext(context.queryClient, context.session.userId);

    const organization = organizationStore.getState();
    const securityDashboardEnabled = organization.hasSecurityPermission();
    const { storeknox: storeKnoxEnabled, rasp: raspEnabled } = organization.features();

    if (!securityDashboardEnabled && !storeKnoxEnabled && !raspEnabled) {
      throw redirect({ to: '/dashboard/projects', replace: true });
    }
  },

  component: HomePage,
});
