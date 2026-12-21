/** What sits between a page and the one that contains it, in the browser tab. */
export const TITLE_SEPARATOR = ' | ';

/**
 * Names a page from itself outwards to the product.
 *
 * @param segments - What names the page, innermost first. One that names nothing adds nothing.
 * @returns The name, for the browser tab.
 */
export function joinDocumentTitle(...segments: Array<string | undefined>) {
  return segments.filter(Boolean).join(TITLE_SEPARATOR);
}
