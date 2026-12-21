import { faker } from '@faker-js/faker';
import { describe, expect, it } from 'vitest';

import { buildGeoLocation } from '@tests/factories';
import type { WorldFeature } from '@/queries/world';

import { buildCountryPaths, MAP_VIEWBOX, toGeoCountry } from './geo-countries';

describe('toGeoCountry', () => {
  it('carries the country, its risk and its hosts', () => {
    const location = buildGeoLocation({
      countryCode: 'IN',
      country_name: 'India',
      is_high_risk_region: true,
    });

    const country = toGeoCountry(location);

    expect(country.code).toBe('IN');
    expect(country.name).toBe('India');
    expect(country.isHighRisk).toBe(true);
    expect(country.hosts).toHaveLength(location.hostUrls?.length ?? 0);
  });

  it('flattens where in the app a host was reached from', () => {
    const location = buildGeoLocation({
      hostUrls: [
        {
          ip: faker.internet.ipv4(),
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
    expect(toGeoCountry(buildGeoLocation({ hostUrls: [] })).hosts).toEqual([]);
  });
});

const feature = (overrides: Partial<WorldFeature> = {}): WorldFeature => ({
  properties: { name: 'IN', countryName: 'India' },
  geometry: { type: 'Polygon', coordinates: [[[0, 0]]] },
  ...overrides,
});

describe('buildCountryPaths', () => {
  it('draws longitude across and latitude down', () => {
    const [path] = buildCountryPaths([
      feature({
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [-180, 90],
              [0, 0],
            ],
          ],
        },
      }),
    ]);

    expect(path?.d).toBe('M0.00,0.00L180.00,90.00Z');
  });

  it('draws a country of several polygons as one outline', () => {
    const [path] = buildCountryPaths([
      feature({
        geometry: { type: 'MultiPolygon', coordinates: [[[[0, 0]]], [[[10, 10]]]] },
      }),
    ]);

    expect(path?.d).toBe('M180.00,90.00ZM190.00,80.00Z');
  });

  it('keys each outline by the country it belongs to', () => {
    expect(buildCountryPaths([feature()])[0]?.code).toBe('IN');
  });

  it('leaves out a feature with no geometry this map draws', () => {
    expect(
      buildCountryPaths([feature({ geometry: { type: 'Point', coordinates: [0, 0] } })])
    ).toEqual([]);
  });

  it('leaves out a feature with no country code', () => {
    expect(buildCountryPaths([feature({ properties: undefined })])).toEqual([]);
  });

  it('leaves out a ring with no points', () => {
    expect(
      buildCountryPaths([feature({ geometry: { type: 'Polygon', coordinates: [[]] } })])
    ).toEqual([]);
  });

  it('spans the whole world in its own units', () => {
    expect(MAP_VIEWBOX).toBe('0 0 360 180');
  });
});
