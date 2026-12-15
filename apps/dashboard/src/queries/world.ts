import { queryOptions } from '@tanstack/react-query';

/** One country in the world map, named by its code and its name. */
export interface WorldFeature {
  properties?: { name?: string; countryName?: string };
  geometry?: { type: string; coordinates: unknown };
}

/** The world map as it is served: one feature per country. */
export interface WorldMap {
  features: WorldFeature[];
}

/** The cache keys for the world map the server locations are drawn on. */
export const worldKeys = {
  all: () => ['world'] as const,
  map: () => [...worldKeys.all(), 'map'] as const,
  countries: () => [...worldKeys.all(), 'countries'] as const,
};

/**
 * Reads the world map.
 *
 * @returns The map, one feature per country.
 */
async function fetchWorldMap(): Promise<WorldMap> {
  const response = await fetch('/world.json');

  if (!response.ok) {
    throw new Error(`The world map could not be read: ${response.status}`);
  }

  return response.json() as Promise<WorldMap>;
}

/**
 * Builds the query for the world map.
 *
 * It ships with the app rather than coming from the API, and never changes, so
 * it is read once per page load.
 *
 * @returns Query options resolving to the map.
 */
export const worldMapOptions = () =>
  queryOptions({
    queryKey: worldKeys.map(),
    queryFn: fetchWorldMap,
    staleTime: Infinity,
  });

/**
 * Builds the query for what each country is called.
 *
 * The same file names the countries it draws, so the names are read from it
 * rather than kept in a second list that could disagree with the map.
 *
 * @returns Query options resolving to each country's name, keyed by its code.
 */
export const worldCountriesOptions = () =>
  queryOptions({
    queryKey: worldKeys.countries(),
    queryFn: fetchWorldMap,
    staleTime: Infinity,

    select: (world: WorldMap) =>
      Object.fromEntries(
        world.features
          .map((feature) => [feature.properties?.name, feature.properties?.countryName])
          .filter((entry): entry is [string, string] => Boolean(entry[0] && entry[1]))
      ),
  });
