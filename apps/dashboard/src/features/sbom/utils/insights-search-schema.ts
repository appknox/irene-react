import { z } from 'zod';

/* The address is read as JSON, so an id of digits or `true` arrives as a number or a boolean. */
const idOf = z.union([z.string(), z.number(), z.boolean()]).transform(String);

/*
  The vulnerability a component's insights are open on lives in the address
  under the name the host app uses, so a link opens the same one in either app. Both
  the standalone route and an embedding host read the address through it.
*/
export const sbomInsightsSearchSchema = z.object({
  /* A name given twice arrives as a list, of which the last counts, as in the host app's router. An empty id names none. */
  vuln: z
    .union([idOf, z.array(idOf)])
    .transform((value) => (Array.isArray(value) ? value.at(-1) : value) || undefined)
    .optional()
    .catch(undefined),
});
