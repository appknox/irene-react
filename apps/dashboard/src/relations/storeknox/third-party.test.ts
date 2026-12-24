import { describe, expect, it } from 'vitest';

import {
  availableStores,
  hasThirdPartyScope,
  regionsByStore,
  riskStatusLabel,
} from '@/relations/storeknox/third-party';

import { ENUMS } from '@irene/enums';
import { buildSkThirdPartyConfig } from '@tests/factories';

const { MINIMAL, MEDIUM, HIGH } = ENUMS.SK_THIRD_PARTY_APP_RISK_STATUS;

const both = buildSkThirdPartyConfig({
  appstore_regions_opted: ['US', 'SG'],
  playstore_regions_opted: ['SA', 'US'],
});

const playOnly = buildSkThirdPartyConfig({
  appstore_regions_opted: [],
  playstore_regions_opted: ['SA', 'US'],
});

const nothing = buildSkThirdPartyConfig({
  appstore_regions_opted: [],
  playstore_regions_opted: [],
});

describe('regionsByStore and availableStores', () => {
  it('lists the opted regions of each store, none without a config', () => {
    expect(regionsByStore(both)).toEqual({ appstore: ['US', 'SG'], playstore: ['SA', 'US'] });
    expect(regionsByStore(null)).toEqual({ appstore: [], playstore: [] });
    expect(regionsByStore(undefined)).toEqual({ appstore: [], playstore: [] });
  });

  it('lists the stores with a region, App Store first', () => {
    expect(availableStores(both)).toEqual(['appstore', 'playstore']);
    expect(availableStores(playOnly)).toEqual(['playstore']);
    expect(availableStores(nothing)).toEqual([]);
  });

  it('reports a scope only when a store has a region', () => {
    expect(hasThirdPartyScope(both)).toBe(true);
    expect(hasThirdPartyScope(playOnly)).toBe(true);
    expect(hasThirdPartyScope(nothing)).toBe(false);
    expect(hasThirdPartyScope(undefined)).toBe(false);
  });
});

describe('riskStatusLabel', () => {
  it('labels the three risk statuses and nothing else', () => {
    expect(riskStatusLabel(MINIMAL)).toBe('minimal');
    expect(riskStatusLabel(MEDIUM)).toBe('medium');
    expect(riskStatusLabel(HIGH)).toBe('high');
    expect(riskStatusLabel(3)).toBeNull();
    expect(riskStatusLabel(-1)).toBeNull();
  });
});
