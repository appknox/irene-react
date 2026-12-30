import type {
  ApiSkThirdPartyConfig,
  ApiSkThirdPartyRiskLabel,
  ApiSkThirdPartyStore,
} from '@irene/api/services/storeknox';

import { ENUMS } from '@irene/enums';

/** The stores third-party scanning covers, App Store first. */
export const SK_THIRD_PARTY_STORES = [
  'appstore',
  'playstore',
] as const satisfies readonly ApiSkThirdPartyStore[];

/**
 * The regions each store is scanned in; a store with none, or no config yet, has an empty list.
 *
 * @param config - The organization's third-party scan config.
 */
export function regionsByStore(
  config: ApiSkThirdPartyConfig | null | undefined
): Record<ApiSkThirdPartyStore, string[]> {
  return {
    appstore: config?.appstore_regions_opted ?? [],
    playstore: config?.playstore_regions_opted ?? [],
  };
}

/**
 * The stores with at least one opted region, App Store first.
 *
 * @param config - The organization's third-party scan config.
 */
export function availableStores(
  config: ApiSkThirdPartyConfig | null | undefined
): ApiSkThirdPartyStore[] {
  const regions = regionsByStore(config);

  return SK_THIRD_PARTY_STORES.filter((store) => regions[store].length > 0);
}

/**
 * Whether any store has a region to list apps for; without one the list is empty and sends no request.
 *
 * @param config - The organization's third-party scan config.
 */
export const hasThirdPartyScope = (config: ApiSkThirdPartyConfig | null | undefined): boolean =>
  availableStores(config).length > 0;

/**
 * The list filter's word for an app's risk status code, or null for a code the enum does not name.
 *
 * @param status - The `risk_status` the server sent.
 */
export function riskStatusLabel(status: number): ApiSkThirdPartyRiskLabel | null {
  switch (status) {
    case ENUMS.SK_THIRD_PARTY_APP_RISK_STATUS.MINIMAL:
      return 'minimal';
    case ENUMS.SK_THIRD_PARTY_APP_RISK_STATUS.MEDIUM:
      return 'medium';
    case ENUMS.SK_THIRD_PARTY_APP_RISK_STATUS.HIGH:
      return 'high';
    default:
      return null;
  }
}

/**
 * The third-party scan config as a screen reads it: the stores and regions it
 * opted into, and whether there is anything to list.
 *
 * @param config - The organization's config, absent while it loads.
 */
export function useSkThirdPartyConfig(config: ApiSkThirdPartyConfig | null | undefined) {
  return {
    config,
    stores: availableStores(config),
    regions: regionsByStore(config),
    hasScope: hasThirdPartyScope(config),
  };
}
