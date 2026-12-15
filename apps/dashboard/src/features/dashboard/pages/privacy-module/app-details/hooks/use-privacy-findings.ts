import { useQuery } from '@tanstack/react-query';

import {
  dangerousPermissionsOptions,
  geoDataOptions,
  geoRequestOptions,
  hasScanFindings,
  permissionRequestOptions,
  piiDataOptions,
  piiRequestOptions,
  trackerRequestOptions,
  trackersOptions,
} from '@/queries/privacy';

import { ENUMS } from '@irene/enums';
import { useOrganization } from '@/hooks/use-organization';
import { organizationAiFeaturesOptions } from '@/queries/organization';

/** What a tab's badge counts, read a page at a time for the two that paginate. */
const COUNT_ONLY = { limit: 1, offset: 0 };

/**
 * Whether personal-data detection is on, which takes both the organization's
 * entitlement and the dashboard's own switch.
 *
 * @returns Whether it is on, and whether that is still being established.
 */
export function usePiiEnabled() {
  const isOrgPiiOn = useOrganization().aiFeatures().pii;
  const organizationId = useOrganization().selectedId();

  const { data: aiFeatures, isPending } = useQuery({
    ...organizationAiFeaturesOptions(organizationId),
    enabled: isOrgPiiOn,
  });

  return {
    isPiiOn: isOrgPiiOn && aiFeatures?.pii === true,
    isPiiOrgOn: isOrgPiiOn,
    isPiiUnknown: isOrgPiiOn && aiFeatures?.pii !== false && isPending,
  };
}

/**
 * Every finding one app's scans produced, and how far each scan got.
 *
 * The four scans run separately and a file may have none of them, so each is
 * asked for on its own and a 404 means "not scanned" rather than an error. The
 * header needs all four counts at once for its badges, so they are read here
 * and the tabs read the same cache entries rather than asking again.
 *
 * @param fileId - The file the scans ran against.
 * @returns Each scan, whether it has been read yet, its findings, and the counts
 * the tabs are badged with.
 */
export function usePrivacyFindings(fileId: number | string) {
  const { isPiiOn } = usePiiEnabled();

  const { data: trackerRequest, isPending: isTrackerRequestPending } = useQuery(
    trackerRequestOptions(fileId)
  );

  const { data: permissionRequest, isPending: isPermissionRequestPending } = useQuery(
    permissionRequestOptions(fileId)
  );

  const { data: piiRequest, isPending: isPiiRequestPending } = useQuery(
    piiRequestOptions(fileId, isPiiOn)
  );

  const { data: geoRequest, isPending: isGeoRequestPending } = useQuery(geoRequestOptions(fileId));

  const { data: trackers } = useQuery(
    trackersOptions(trackerRequest?.id, COUNT_ONLY, hasScanFindings(trackerRequest?.status))
  );

  const { data: permissions } = useQuery(
    dangerousPermissionsOptions(
      permissionRequest?.id,
      COUNT_ONLY,
      hasScanFindings(permissionRequest?.status)
    )
  );

  const { data: piiData } = useQuery(
    piiDataOptions(piiRequest?.id, hasScanFindings(piiRequest?.status))
  );

  const { data: geoData } = useQuery(
    geoDataOptions(geoRequest?.id, hasScanFindings(geoRequest?.status))
  );

  return {
    trackerRequest,
    permissionRequest,
    piiRequest,
    geoRequest,
    isTrackerRequestPending,
    isPermissionRequestPending,
    isPiiRequestPending: isPiiOn && isPiiRequestPending,
    isGeoRequestPending,

    trackerCount: trackers?.count ?? 0,
    permissionCount: permissions?.count ?? 0,
    piiCount: piiData?.count ?? 0,
    geoCount: geoData?.count ?? 0,

    /* A badge is drawn only where the scan actually produced something to count. */
    hasPiiFindings: hasScanFindings(piiRequest?.status),
    hasGeoFindings: hasScanFindings(geoRequest?.status),

    /* The report is held back while personal data is still being looked for. */
    isPiiRunning:
      piiRequest?.status === ENUMS.PM_PII_STATUS.STARTED ||
      piiRequest?.status === ENUMS.PM_PII_STATUS.PENDING,
  };
}
