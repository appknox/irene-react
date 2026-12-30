import { z } from 'zod';
import { numberOf } from './search-values';

/*
  The page an app's past analyses are on lives in the address under the names the host app
  uses, so a link opens the same page in either app. Each key is optional rather than
  defaulted, since a validated default is written back into the address; the page
  fills the defaults in as it reads them. The standalone route and the embedded screen
  both read the address through it.
*/
export const appScansSearchSchema = z.object({
  scan_limit: numberOf,
  scan_offset: numberOf,
});
