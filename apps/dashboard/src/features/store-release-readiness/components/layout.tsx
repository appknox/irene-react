import { Outlet } from '@tanstack/react-router';

import { Upselling } from '@/features/store-release-readiness/components/upselling';
import { useOrganization } from '@/hooks/use-organization';

/** The pages under Store Release Readiness, or the upsell for an organization without it. */
export function StoreReleaseReadinessLayout() {
  const hasStoreReleaseReadiness = useOrganization().features().store_release_readiness;

  return hasStoreReleaseReadiness ? <Outlet /> : <Upselling />;
}
