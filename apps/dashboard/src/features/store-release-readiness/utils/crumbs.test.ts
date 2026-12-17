import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import {
  policyDetailsCrumb,
  scanResultsCrumb,
  storeReleaseReadinessCrumb,
} from '@/features/store-release-readiness/utils/crumbs';

import { akMT } from '@irene/translations/intl';
import { declaredCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

describe('storeReleaseReadinessCrumb', () => {
  it('starts the trail again at the list of scans', () => {
    expect(storeReleaseReadinessCrumb()).toEqual({
      title: akMT('storeReleaseReadiness.title'),
      route: 'authenticated.dashboard.store-release-readiness.index',
      to: '/dashboard/store-release-readiness',
      routeGroup: 'store-release-readiness',
      isRootCrumb: true,
    });
  });

  it('reads a step the host recorded for the list back as the list', () => {
    expect(declaredCrumb('authenticated.dashboard.store-release-readiness')).toEqual(
      storeReleaseReadinessCrumb()
    );
  });
});

describe('scanResultsCrumb', () => {
  it('names the scan it is of and hangs off the list of scans', () => {
    const scanId = String(faker.number.int({ min: 1, max: 9999 }));

    expect(scanResultsCrumb(scanId)).toEqual({
      title: akMT('scanResults'),
      route: 'authenticated.dashboard.store-release-readiness.scan-results',
      to: `/dashboard/store-release-readiness/scan-results/${scanId}`,
      models: [scanId],
      routeGroup: 'store-release-readiness',
      parentCrumb: storeReleaseReadinessCrumb(),
    });
  });
});

describe('policyDetailsCrumb', () => {
  it('names the finding and its scan and hangs off the scan results', () => {
    const scanId = String(faker.number.int({ min: 1, max: 9999 }));
    const findingId = String(faker.number.int({ min: 1, max: 9999 }));

    expect(policyDetailsCrumb(scanId, findingId)).toEqual({
      title: akMT('storeReleaseReadiness.policyDetails'),
      route: 'authenticated.dashboard.store-release-readiness.finding',
      to: `/dashboard/store-release-readiness/scan-results/${scanId}/findings/${findingId}`,
      models: [scanId, findingId],
      routeGroup: 'store-release-readiness',
      parentCrumb: scanResultsCrumb(scanId),
    });
  });
});
