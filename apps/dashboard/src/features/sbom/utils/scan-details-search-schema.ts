import { z } from 'zod';
import { numberOf, textOf } from './search-values';

/*
  A yes-or-no key stays a boolean when it arrives as one: the router writes a
  text `true` back in quotes, which the host app would not read as true.
*/
const flagOf = z.union([z.boolean(), z.string()]).optional().catch(undefined);

/*
  What the scan details are narrowed to lives in the address under the names the host app
  uses, so a link opens the same view in either app. Each key is optional rather than
  defaulted, since a validated default is written back into the address; the page
  fills the defaults in as it reads them.
*/
export const scanDetailsSearchSchema = z.object({
  component_limit: numberOf,
  component_offset: numberOf,
  component_query: textOf,
  component_type: numberOf,
  is_dependency: flagOf,
  view_type: textOf,
  is_ai_component: flagOf,
  ai_artifact_class: textOf,
  ai_confidence: textOf,
  ordering: textOf,
  reachability: textOf,
  tab: textOf,
});
