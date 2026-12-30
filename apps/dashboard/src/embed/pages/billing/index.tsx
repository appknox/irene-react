import { BillingPage } from '@/features/billing/pages/billing';
import { SubscriptionPage } from '@/features/billing/pages/subscription';

import { createEmbeddedScreen } from '../create-screen';

/**
 * Billing, as a screen drawn inside the host's own route.
 *
 * One page under one address, so `hostRouteOf` is left at its default. The
 * host names the browser tab, so the screen declares no title of its own.
 */
export const Billing = createEmbeddedScreen({
  basePath: '/dashboard/billing',
  defaultPath: '/dashboard/billing',

  pages: [{ path: '/', component: BillingPage }],
});

/**
 * The subscription term and licenses, drawn inside the host's own route.
 *
 * A screen of its own rather than a page of the billing screen: the host
 * serves `/dashboard/subscription` from a route of its own, and only an owner
 * whose organization shows the page reaches it, which that route decides
 * before this screen is mounted.
 */
export const Subscription = createEmbeddedScreen({
  basePath: '/dashboard/subscription',
  defaultPath: '/dashboard/subscription',

  pages: [{ path: '/', component: SubscriptionPage }],
});
