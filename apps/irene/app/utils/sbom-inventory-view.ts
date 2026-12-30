/*
  What the SBOM component inventory is narrowed to, as its controller's query params hold it. The
  React screen writes the same names into the address, so they are read back from there.
*/

import {
  heldView,
  searchAt,
  viewFromAddress,
  type SbomListView,
} from 'irene/utils/sbom-list-view';

const VIEW_PARAMS = [
  'component_limit',
  'component_offset',
  'component_query',
  'component_type',
] as const;

const INVENTORY_ADDRESS = '/dashboard/sbom/component-inventory';

/** The search, the type and the page, each left out where the address names none. */
export type SbomInventoryView = SbomListView<(typeof VIEW_PARAMS)[number]>;

/**
 * The view an address asks for, each text as the address holds it (`viewFromAddress`).
 *
 * @param search - The address's query string.
 * @returns A value for every param, undefined where the address has none.
 */
export const inventoryViewFromAddress = (search: string): SbomInventoryView =>
  viewFromAddress(VIEW_PARAMS, search);

/**
 * The query string of the open address, where that is the inventory's.
 *
 * After Back or Forward it is another page's while irene still reads that page, and scan details
 * names its params the same.
 *
 * @param location - The browser's location.
 * @returns The query string, or undefined on another page's address.
 */
export const openInventorySearch = (
  location: Pick<Location, 'pathname' | 'search'>
): string | undefined => searchAt(location, INVENTORY_ADDRESS);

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
  heldView(VIEW_PARAMS, holder);
