/*
  What an SBOM list is narrowed to, as its controller's query params hold it. The React screen
  writes the same names into the address, so they are read back from there.
*/

/** Where React leaves a list's address ahead of Back and Forward (`embed/pages/sbom/list-step.ts`). */
export const LIST_LEFT_KEY = 'irene:sbom-list-left';

/** The apps list's address, without a filter. */
export const APPS_ADDRESS = '/dashboard/sbom/apps';

/** The query params the apps list is narrowed by. */
export const APPS_VIEW_PARAMS = [
  'app_limit',
  'app_offset',
  'app_query',
  'app_platform',
] as const;

/** The query params an app's past analyses are paged by. */
export const APP_SCANS_VIEW_PARAMS = ['scan_limit', 'scan_offset'] as const;

/** A list's query params, each left out where the address names none. */
export type SbomListView<Param extends string> = Partial<Record<Param, string>>;

export type SbomAppsView = SbomListView<(typeof APPS_VIEW_PARAMS)[number]>;

export type SbomAppScansView = SbomListView<
  (typeof APP_SCANS_VIEW_PARAMS)[number]
>;

/** A view with every param, so that one the source leaves out clears what is held. */
const viewOf = <Param extends string>(
  params: readonly Param[],
  read: (param: Param) => string | undefined
) =>
  Object.fromEntries(
    params.map((param) => [param, read(param)])
  ) as SbomListView<Param>;

/**
 * The view an address asks for.
 *
 * A text is kept exactly as the address holds it, quotes included: the React router quotes a text
 * that reads as JSON, such as `"1.10"`, and a link irene writes has to carry the quotes for React
 * to read the same text.
 *
 * @param params - The list's query params.
 * @param search - The address's query string.
 * @returns A value for every param, undefined where the address has none.
 */
export function viewFromAddress<Param extends string>(
  params: readonly Param[],
  search: string
): SbomListView<Param> {
  const named = new URLSearchParams(search);

  return viewOf(params, (param) => named.get(param) ?? undefined);
}

/**
 * The view a controller holds, without the rest of the controller.
 *
 * @param params - The list's query params.
 * @param holder - The list's controller.
 * @returns A value for every param, undefined where it holds none.
 */
export const heldView = <Param extends string>(
  params: readonly Param[],
  holder: SbomListView<Param>
): SbomListView<Param> => viewOf(params, (param) => holder[param]);

/** The apps list's view in an address; see `viewFromAddress`. */
export const appsViewFromAddress = (search: string): SbomAppsView =>
  viewFromAddress(APPS_VIEW_PARAMS, search);

/** The page of past analyses in an address; see `viewFromAddress`. */
export const appScansViewFromAddress = (search: string): SbomAppScansView =>
  viewFromAddress(APP_SCANS_VIEW_PARAMS, search);

/**
 * The address of an app's past analyses, at the first page.
 *
 * @param projectId - The SBOM project.
 */
export const appScansAddress = (projectId: string): string =>
  `${APPS_ADDRESS}/${projectId}/scans`;

/**
 * The query string of an address, where that is the page's.
 *
 * @param location - The address.
 * @param page - The page's address, without a query string.
 * @returns The query string, or undefined on another page's address.
 */
export const searchAt = (
  { pathname, search }: Pick<Location, 'pathname' | 'search'>,
  page: string
): string | undefined =>
  pathname.replace(/\/$/, '') === page ? search : undefined;

/**
 * The query string a list is being left at.
 *
 * React changes the address without telling irene. While that is still the list's (irene writes
 * the next one after leaving) it is taken from there. After Back or Forward it is another page's,
 * and is taken from where React left it ahead of irene. What was left is forgotten either way, so
 * that it is not taken for a later visit.
 *
 * @param window - The browser's window.
 * @param page - The list's address, without a query string.
 * @returns The query string, or undefined where neither names the list.
 */
export function takeSearchLeftAt(
  { location, sessionStorage }: Pick<Window, 'location' | 'sessionStorage'>,
  page: string
): string | undefined {
  const left = sessionStorage.getItem(LIST_LEFT_KEY);

  sessionStorage.removeItem(LIST_LEFT_KEY);

  return (
    searchAt(location, page) ??
    (left ? searchAt(new URL(left, 'https://irene'), page) : undefined)
  );
}
