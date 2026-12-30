/*
  What the SBOM component inventory is narrowed to, as its controller's query params hold it. The
  React screen writes the same names into the address, so they are read back from there.
*/

const VIEW_PARAMS = [
  'component_limit',
  'component_offset',
  'component_query',
  'component_type',
] as const;

const INVENTORY_ADDRESS = '/dashboard/sbom/component-inventory';

/** The search, the type and the page, each left out where the address names none. */
export type SbomInventoryView = Partial<
  Record<(typeof VIEW_PARAMS)[number], string>
>;

/** A view with every param, so that one the source leaves out clears what is held. */
const viewOf = (read: (param: keyof SbomInventoryView) => string | undefined) =>
  Object.fromEntries(
    VIEW_PARAMS.map((param) => [param, read(param)])
  ) as SbomInventoryView;

/**
 * The view an address asks for.
 *
 * A text is kept exactly as the address holds it, quotes included: the React router quotes a text
 * that reads as JSON, such as `"1.10"`, and a link irene writes has to carry the quotes for React
 * to read the same text.
 *
 * @param search - The address's query string.
 * @returns A value for every param, undefined where the address has none.
 */
export function inventoryViewFromAddress(search: string): SbomInventoryView {
  const params = new URLSearchParams(search);

  return viewOf((param) => params.get(param) ?? undefined);
}

/**
 * The query string of the open address, where that is the inventory's.
 *
 * After Back or Forward it is another page's while irene still reads that page, and scan details
 * names its params the same.
 *
 * @param location - The browser's location.
 * @returns The query string, or undefined on another page's address.
 */
export const openInventorySearch = ({
  pathname,
  search,
}: Pick<Location, 'pathname' | 'search'>): string | undefined =>
  pathname.replace(/\/$/, '') === INVENTORY_ADDRESS ? search : undefined;

/**
 * A text as the address has to hold it for the React router to read that very text.
 *
 * The router reads each param as JSON, so `1.10` would come out as the number 1.1. It quotes such
 * a text when it writes one itself, and leaves any other as it is.
 *
 * @param text - The text to search for.
 */
export function inventoryAddressText(text: string): string {
  try {
    JSON.parse(text);
  } catch {
    return text;
  }

  return JSON.stringify(text);
}

/**
 * The view a controller holds, without the rest of the controller.
 *
 * @param holder - The inventory's controller.
 * @returns A value for every param, undefined where it holds none.
 */
export const inventoryViewOf = (holder: SbomInventoryView): SbomInventoryView =>
  viewOf((param) => holder[param]);
