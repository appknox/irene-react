import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { RaspPolicyLayout } from '@/features/rasp';

/* The Policy section: its header and tabs around whichever tab is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/policy')({
  staticData: { pageTitle: () => akMT('rasp.policy.title') },

  /* The app the section works on; an app's Policy tab opens the section on it. */
  validateSearch: z.object({ app: z.string().max(255).optional() }),

  component: function PolicyRoute() {
    const { app } = Route.useSearch();

    return <RaspPolicyLayout app={app} />;
  },
});
