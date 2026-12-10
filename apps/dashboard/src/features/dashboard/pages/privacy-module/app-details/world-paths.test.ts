import { describe, expect, it } from 'vitest';

import type { WorldFeature } from '@/queries/world';

import { buildCountryPaths, MAP_VIEWBOX } from './world-paths';

const feature = (overrides: Partial<WorldFeature> = {}): WorldFeature => ({
  properties: { name: 'IN', countryName: 'India' },
  geometry: { type: 'Polygon', coordinates: [[[0, 0]]] },
  ...overrides,
});

describe('buildCountryPaths', () => {
  it('draws longitude across and latitude down', () => {
    const [path] = buildCountryPaths([
      feature({ geometry: { type: 'Polygon', coordinates: [[[-180, 90], [0, 0]]] } }),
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
