import { z } from 'zod';
import { ENUMS } from '@irene/enums';

/** The value the platform and rejection-risk filters take while they are not narrowing the list. */
export const ALL_FILTER = -1;

/** The page sizes the list offers. */
export const LIST_PAGE_SIZES = [12, 24, 48];

/** The platforms the list can be narrowed to, `ALL_FILTER` included. */
export const PLATFORM_FILTERS = [ALL_FILTER, ENUMS.PLATFORM.ANDROID, ENUMS.PLATFORM.IOS];

/** The rejection risks the list can be narrowed to, `ALL_FILTER` included. */
export const VERDICT_FILTERS = [
  ALL_FILTER,
  ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK,
  ENUMS.STORE_RELEASE_VERDICT.MODERATE_REJECTION_RISK,
  ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK,
];

/** The list's search as it stands with nothing set, which is also what is left out of the URL. */
export const LIST_SEARCH_DEFAULTS = {
  app_limit: LIST_PAGE_SIZES[0],
  app_offset: 0,
  app_query: '',
  app_platform: ALL_FILTER,
  app_rejection_risk: ALL_FILTER,
};

/**
 * A filter that accepts only the options it offers.
 *
 * @param options - The values the filter's select lists.
 * @returns A schema that reads anything else as "all".
 */
const filterOf = (options: number[]) =>
  z
    .number()
    .refine((value) => options.includes(value))
    .default(ALL_FILTER)
    .catch(ALL_FILTER);

/*
  The page and filters of the scan list, kept in the URL under the names the
  older dashboard used, so a link already shared still opens the same list. A
  value that cannot be read, or a filter value the selects do not offer, falls
  back to its default rather than failing the page.
*/
export const listSearchSchema = z.object({
  app_limit: z
    .number()
    .int()
    .positive()
    .default(LIST_SEARCH_DEFAULTS.app_limit)
    .catch(LIST_SEARCH_DEFAULTS.app_limit),
  app_offset: z.number().int().min(0).default(0).catch(0),
  /* The URL is read as JSON, so a search of digits or `true` arrives as a number or a boolean. */
  app_query: z.union([z.string(), z.number(), z.boolean()]).transform(String).default('').catch(''),
  app_platform: filterOf(PLATFORM_FILTERS),
  app_rejection_risk: filterOf(VERDICT_FILTERS),
});

/** The list's search once read. */
export type ListSearch = z.infer<typeof listSearchSchema>;
