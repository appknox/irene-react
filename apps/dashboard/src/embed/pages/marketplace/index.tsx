import { MarketplacePage } from '@/features/marketplace/pages/marketplace';
import { createEmbeddedScreen } from '../create-screen';

/**
 * The marketplace, as a screen drawn inside the host's own route.
 *
 * One page under one address, so `hostRouteOf` is left at its default. The
 * host names the browser tab, and its route turns the page away on a
 * deployment without the marketplace, so the screen declares neither.
 */
export const Marketplace = createEmbeddedScreen({
  basePath: '/dashboard/marketplace',
  defaultPath: '/dashboard/marketplace',

  pages: [{ path: '/', component: MarketplacePage }],
});
