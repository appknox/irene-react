import { describe, expect, it } from 'vitest';

import {
  dangerousPermissionsOptions,
  geoDataOptions,
  piiDataOptions,
  privacyKeys,
  trackersOptions,
} from './privacy';

const page = { limit: 10, offset: 0 };

describe('trackersOptions', () => {
  it('waits for the scan it reads from', () => {
    const options = trackersOptions(undefined, page, true);

    expect(options.enabled).toBe(false);
    expect(options.queryKey).toEqual(privacyKeys.trackers('none', page));
  });

  it('waits for a scan that found nothing to read', () => {
    expect(trackersOptions(5, page, false).enabled).toBe(false);
  });

  it('reads the page once the scan has findings', () => {
    const options = trackersOptions(5, page, true);

    expect(options.enabled).toBe(true);
    expect(options.queryKey).toEqual(privacyKeys.trackers(5, page));
  });
});

describe('dangerousPermissionsOptions', () => {
  it('waits for the scan it reads from', () => {
    const options = dangerousPermissionsOptions(undefined, page, true);

    expect(options.enabled).toBe(false);
    expect(options.queryKey).toEqual(privacyKeys.permissions('none', page));
  });

  it('reads the page once the scan has findings', () => {
    expect(dangerousPermissionsOptions(5, page, true).enabled).toBe(true);
  });
});

describe('piiDataOptions', () => {
  it('waits for the scan it reads from', () => {
    const options = piiDataOptions(undefined, true);

    expect(options.enabled).toBe(false);
    expect(options.queryKey).toEqual(privacyKeys.piiData('none'));
  });

  it('reads the findings once the scan has them', () => {
    expect(piiDataOptions(5, true).enabled).toBe(true);
  });
});

describe('geoDataOptions', () => {
  it('waits for the scan it reads from', () => {
    const options = geoDataOptions(undefined, true);

    expect(options.enabled).toBe(false);
    expect(options.queryKey).toEqual(privacyKeys.geoData('none'));
  });

  it('reads the findings once the scan has them', () => {
    expect(geoDataOptions(5, true).enabled).toBe(true);
  });
});
