import { z } from 'zod';
import { numberOf, textOf } from './search-values';

/*
  What the component inventory is narrowed to lives in the address under the names
  the host app uses, so a link opens the same page of the same search in either app. Each
  key is optional rather than defaulted, since a validated default is written back
  into the address; the page fills the defaults in as it reads them.
*/
export const inventorySearchSchema = z.object({
  component_limit: numberOf,
  component_offset: numberOf,
  component_query: textOf,

  /* A type's name, such as `library`; one the page does not know is kept. */
  component_type: textOf,
});
