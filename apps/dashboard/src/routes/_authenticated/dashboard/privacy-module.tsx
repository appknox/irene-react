import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { PrivacyModuleScreen } from '@/features/dashboard/pages/privacy-module/route-screen';

import {
  ALL_PLATFORMS,
  DEFAULT_PAGE_SIZE,
} from '@/features/dashboard/pages/privacy-module/list-params';

/* The apps the privacy module reports on, or what the module is for an organization
   that has not bought it. */
export const Route = createFileRoute('/_authenticated/dashboard/privacy-module')({
  staticData: { pageTitle: () => akMT('privacyModule.title') },

  /*
    What the list is narrowed to lives in the address, under the names the other
    app uses, so a link opens the same page of the same list in either of them.
    `catch` keeps a hand-edited address from erroring the page.
  */
  validateSearch: z.object({
    app_limit: z.number().default(DEFAULT_PAGE_SIZE).catch(DEFAULT_PAGE_SIZE),
    app_offset: z.number().default(0).catch(0),
    app_query: z.string().default('').catch(''),
    app_platform: z.number().default(ALL_PLATFORMS).catch(ALL_PLATFORMS),
  }),

  component: PrivacyModuleScreen,
});
