/**
 * Which addresses are the screen's.
 *
 * The screen's declaration takes both fields as they are, and `isScreenAddress`
 * reads the same two, so what the screen draws is written down once.
 */
export const SCREEN_ADDRESSES = {
  basePath: '/dashboard/sbom',

  /* The component inventory is the host's, so Back and Forward to it are left to the host. */
  handedOverPaths: ['/dashboard/sbom/component-inventory'],
};

/**
 * Whether an address is one the screen draws, by the rule `createEmbeddedScreen` applies.
 *
 * @param pathname - The address, without its search.
 */
export const isScreenAddress = (pathname: string) =>
  pathname.startsWith(SCREEN_ADDRESSES.basePath) &&
  !SCREEN_ADDRESSES.handedOverPaths.some((handedOver) => pathname.startsWith(handedOver));
