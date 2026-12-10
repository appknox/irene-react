import type { WorldFeature } from '@/queries/world';

/** How wide the drawing is in its own units, which is one unit per degree of longitude. */
const MAP_WIDTH = 360;

/** How tall it is, which is one unit per degree of latitude. */
const MAP_HEIGHT = 180;

/** The drawing's own coordinate space, longitude across and latitude down. */
export const MAP_VIEWBOX = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;

/** How many decimals a coordinate keeps, which is about a kilometre at the equator. */
const PRECISION = 2;

/** One country's outline, ready to draw. */
export interface CountryPath {
  code: string;
  d: string;
}

/** A ring of points, as GeoJSON gives them: longitude first, then latitude. */
type Ring = Array<[number, number]>;

/**
 * Turns one ring into a closed sub-path.
 *
 * The projection is equirectangular — longitude straight across, latitude
 * straight down. It distorts the far north and south, which a map read for
 * "which countries" rather than "how big" can carry.
 *
 * @param ring - The ring's points.
 * @returns The sub-path, or nothing for a ring with no points.
 */
function _ringToPath(ring: Ring): string {
  if (ring.length === 0) {
    return '';
  }

  const points = ring.map(([longitude, latitude]) => {
    const x = (longitude + 180).toFixed(PRECISION);
    const y = (90 - latitude).toFixed(PRECISION);

    return `${x},${y}`;
  });

  return `M${points.join('L')}Z`;
}

/**
 * Pulls the rings out of one feature's geometry.
 *
 * A country is one polygon or several — an archipelago, or a mainland with
 * islands — and both are drawn the same way, as one path of several rings.
 *
 * @param geometry - The feature's geometry.
 * @returns Every ring the country is drawn from.
 */
function _ringsOf(geometry: WorldFeature['geometry']): Ring[] {
  if (geometry?.type === 'Polygon') {
    return geometry.coordinates as Ring[];
  }

  if (geometry?.type === 'MultiPolygon') {
    return (geometry.coordinates as Ring[][]).flat();
  }

  return [];
}

/**
 * Turns the world map into one outline per country.
 *
 * @param features - The map's features, one per country.
 * @returns Each country's outline, keyed by its code.
 */
export function buildCountryPaths(features: WorldFeature[]): CountryPath[] {
  return features
    .map((feature) => ({
      code: feature.properties?.name ?? '',
      d: _ringsOf(feature.geometry).map(_ringToPath).join(''),
    }))
    .filter((path) => path.code !== '' && path.d !== '');
}
