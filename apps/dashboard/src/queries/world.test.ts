import { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from '@tests/server';

import { worldCountriesOptions, worldMapOptions, type WorldMap } from './world';

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('worldMapOptions', () => {
  it('reads the map the server locations are drawn on', async () => {
    server.use(
      http.get('*/world.json', () =>
        HttpResponse.json({
          features: [{ properties: { name: 'IN', countryName: 'India' } }],
        })
      )
    );

    const world = await client().fetchQuery(worldMapOptions());

    expect(world.features).toHaveLength(1);
  });

  it('fails where the map cannot be read', async () => {
    server.use(http.get('*/world.json', () => new HttpResponse(null, { status: 404 })));

    await expect(client().fetchQuery(worldMapOptions())).rejects.toThrow(
      'The world map could not be read: 404'
    );
  });
});

describe('worldCountriesOptions', () => {
  const nameCountries = (world: WorldMap) => {
    const { select } = worldCountriesOptions();

    expect(select).toBeDefined();

    return select?.(world);
  };

  it('names each country by its code', () => {
    const names = nameCountries({
      features: [
        { properties: { name: 'IN', countryName: 'India' } },
        { properties: { name: 'BR', countryName: 'Brazil' } },
      ],
    });

    expect(names).toEqual({ IN: 'India', BR: 'Brazil' });
  });

  it('leaves out a feature that names no country', () => {
    expect(
      nameCountries({ features: [{ properties: { name: 'IN' } }, { properties: undefined }] })
    ).toEqual({});
  });
});
