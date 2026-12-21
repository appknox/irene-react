import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { akMT } from '@irene/translations/intl';
import { SbomAppsRouteScreen } from '@/features/sbom/route-screens';
import { sbomAppsCrumb } from '@/features/sbom/utils/crumbs';

/* A number the address could not be read as is left out, so the list opens on its default. */
const numberOf = z.coerce.number().optional().catch(undefined);

/* The apps with an SBOM, narrowed and paged through the address. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom/apps')({
  staticData: {
    pageTitle: () => `${akMT('apps').trim()} | ${akMT('SBOM')}`,
    breadcrumb: sbomAppsCrumb,
  },

  /*
    What the list is narrowed to lives in the address under the names irene uses,
    so a link opens the same page of the same list in either app. Each key is
    optional rather than defaulted, since a validated default is written back
    into the address and would put a cleared filter there again; the page fills
    the defaults in as it reads them. `catch` keeps a hand-edited address from
    erroring the page.
  */
  validateSearch: z.object({
    app_limit: numberOf,
    app_offset: numberOf,
    app_platform: numberOf,

    /* The address is read as JSON, so a search of digits or `true` arrives as a number or a boolean. */
    app_query: z
      .union([z.string(), z.number(), z.boolean()])
      .transform(String)
      .optional()
      .catch(undefined),
  }),

  component: SbomAppsRouteScreen,
});
