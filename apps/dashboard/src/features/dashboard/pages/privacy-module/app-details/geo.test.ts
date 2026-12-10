import { describe, expect, it } from 'vitest';

import { buildGeoLocation } from '@tests/factories';

import { toGeoCountry } from './geo';

describe('toGeoCountry', () => {
  it('carries the country, its risk and its hosts', () => {
    const location = buildGeoLocation({
      country_code: 'IN',
      country_name: 'India',
      is_high_risk_region: true,
    });

    const country = toGeoCountry(location);

    expect(country.code).toBe('IN');
    expect(country.name).toBe('India');
    expect(country.isHighRisk).toBe(true);
    expect(country.hosts).toHaveLength(location.host_urls?.length ?? 0);
  });

  it('flattens where in the app a host was reached from', () => {
    const location = buildGeoLocation({
      host_urls: [
        {
          ip: '1.2.3.4',
          cidr: '0.0.0.0/0',
          domain: 'api.example.com',
          source: 'BINARY',
          source_location: ['com/example/Api.java'],
        },
      ],
    });

    expect(toGeoCountry(location).hosts[0]?.source).toBe('["com/example/Api.java"]');
  });

  it('reads a country with no hosts as having none', () => {
    expect(toGeoCountry(buildGeoLocation({ host_urls: [] })).hosts).toEqual([]);
  });
});
