import type { ApiGeoHostUrl, ApiGeoLocation } from '@irene/api/services/privacy';

/** One country as the map and the panel beside it read it. */
export interface GeoCountry {
  code: string;
  name: string;
  isHighRisk: boolean;
  hosts: Array<ApiGeoHostUrl & { source: string }>;
}

/**
 * Turns one country's findings into what the map and the panel read.
 *
 * `source_location` arrives as a list of places in the app; the panel shows it
 * as one line, so it is flattened here rather than in the markup.
 *
 * @param location - The country as the API returns it.
 * @returns The country, its risk, and the hosts reached in it.
 */
export const toGeoCountry = (location: ApiGeoLocation): GeoCountry => ({
  code: location.country_code,
  name: location.country_name,
  isHighRisk: location.is_high_risk_region,

  hosts: location.host_urls.map((host) => ({
    ...host,
    source: JSON.stringify(host.source_location),
  })),
});
