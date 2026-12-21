import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { PrivacyModuleScreen } from '@/features/dashboard/pages/privacy-module/route-screen';

/* The apps the privacy module reports on, or what the module is for an organization
   that has not bought it. */
export const Route = createFileRoute('/_authenticated/dashboard/privacy-module')({
  staticData: { pageTitle: () => akMT('privacyModule.title') },

  /*
    What the list is narrowed to lives in the address, under the names the other
    app uses, so a link opens the same page of the same list in either of them.
    Each key is optional rather than defaulted, since a validated default is
    written back into the address and would put a cleared filter there again;
    the screen fills the defaults in as it reads them. `catch` keeps a
    hand-edited address from erroring the page.
  */
  validateSearch: z.object({
    app_limit: z.number().optional().catch(undefined),
    app_offset: z.number().optional().catch(undefined),
    app_query: z.string().optional().catch(undefined),
    app_platform: z.number().optional().catch(undefined),
  }),

  component: PrivacyModuleScreen,
});
