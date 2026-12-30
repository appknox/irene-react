/**
 * Which addresses are the screen's.
 *
 * The screen's declaration takes the field as it is, and `isScreenAddress`
 * reads the same one, so what the screen draws is written down once.
 */
export const SCREEN_ADDRESSES = { basePath: '/dashboard/sbom' };

/**
 * Whether an address is one the screen draws, by the rule `createEmbeddedScreen` applies.
 *
 * @param pathname - The address, without its search.
 */
export const isScreenAddress = (pathname: string) => pathname.startsWith(SCREEN_ADDRESSES.basePath);
