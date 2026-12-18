import { createFileRoute, redirect } from '@tanstack/react-router';

import { organizationStore } from '@irene/api/stores/organization';
import { akMT } from '@irene/translations/intl';
import { setupUserAndOrgContext } from '@/actions/setup-user-context';
import { RaspLayout } from '@/layouts/rasp-layout';

/* RASP is its own product, so it renders its own layout rather than the dashboard's. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp')({
  staticData: { pageTitle: () => akMT('rasp.title') },

  /*
    RASP is offered only to an organization with `features.rasp`; mycroft
    answers 404 for every RASP call of any other, so such an account is sent
    home rather than shown pages that cannot load.

    `setupUserAndOrgContext` is awaited here, as on the home route, because the
    parent's loader that fills `organizationStore` runs after every guard.
  */
  beforeLoad: async ({ context }) => {
    await setupUserAndOrgContext(context.queryClient, context.session.userId);

    if (!organizationStore.getState().features().rasp) {
      throw redirect({ to: '/dashboard/home', replace: true });
    }
  },

  component: RaspLayout,
});
