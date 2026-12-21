import { z } from 'zod';

/* A number the address could not be read as is left out, so the list opens on its default. */
const numberOf = z.coerce.number().optional().catch(undefined);

/*
  What the apps list is narrowed to lives in the address under the names irene uses,
  so a link opens the same page of the same list in either app. Each key is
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

  /* The address is read as JSON, so a search of digits or `true` arrives as a number or a boolean. */
  app_query: z
    .union([z.string(), z.number(), z.boolean()])
    .transform(String)
    .optional()
    .catch(undefined),
});
