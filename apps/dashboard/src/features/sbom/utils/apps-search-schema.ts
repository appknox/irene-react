import { z } from 'zod';
import { numberOf, textOf } from './search-values';

/*
  What the apps list is narrowed to lives in the address under the names the host app
  uses, so a link opens the same page of the same list in either app. Each key is
  optional rather than defaulted, since a validated default is written back
  into the address and would put a cleared filter there again; the page fills
  the defaults in as it reads them. `catch` keeps a hand-edited address from
  erroring the page.

  The standalone route and the embedded screen both read the address through it.
*/
export const appsSearchSchema = z.object({
  app_limit: numberOf,
  app_offset: numberOf,
  app_platform: numberOf,
  app_query: textOf,
});
