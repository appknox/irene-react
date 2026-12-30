import { z } from 'zod';

/* A number the address could not be read as is left out, so the list opens on its default. */
const numberOf = z.coerce.number().optional().catch(undefined);

/* The address is read as JSON, so a text of digits or `true` arrives as a number or a boolean. */
const textOf = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .optional()
  .catch(undefined);

/*
  What the component inventory is narrowed to lives in the address under the names
  irene uses, so a link opens the same page of the same search in either app. Each
  key is optional rather than defaulted, since a validated default is written back
  into the address; the page fills the defaults in as it reads them.
*/
export const inventorySearchSchema = z.object({
  component_limit: numberOf,
  component_offset: numberOf,
  component_query: textOf,

  /* A type's name, such as `library`; one the page does not know is kept, as irene keeps it. */
  component_type: textOf,
});
