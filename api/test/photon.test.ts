import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../src/env';
import { searchGeocoder } from '../src/lib/geocode';

const env = { GEOCODE_USER_AGENT: 'plan-d-test' } as unknown as Env;

const photonBody = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [139.6917, 35.6895] },
      properties: {
        osm_type: 'R',
        osm_id: 1543125,
        type: 'city',
        name: 'Tokyo',
        country: 'Japan',
        countrycode: 'JP',
        state: 'Tokyo',
        extent: [139.5, 35.9, 139.95, 35.5],
      },
    },
  ],
};

const expectedTokyo = {
  name: 'Tokyo',
  countryCode: 'JP',
  displayName: 'Tokyo, Japan',
  level: 'city',
  lat: 35.6895,
  lng: 139.6917,
  bbox: [139.5, 35.5, 139.95, 35.9],
  providerRef: 'relation:1543125',
};

function stubFetch(nominatim: () => Response) {
  const fetchMock = vi.fn(async (input: URL | RequestInfo) => {
    if (String(input).includes('nominatim')) return nominatim();
    return new Response(JSON.stringify(photonBody), { headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchGeocoder Photon fallback', () => {
  it('returns mapped Photon results when Nominatim is blocked', async () => {
    const fetchMock = stubFetch(() => new Response('blocked', { status: 403 }));

    const results = await searchGeocoder(env, 'tokyo');

    expect(results).toEqual([expectedTokyo]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns mapped Photon results when Nominatim returns no results', async () => {
    stubFetch(() => new Response('[]', { headers: { 'Content-Type': 'application/json' } }));

    const results = await searchGeocoder(env, 'tokyo');

    expect(results).toEqual([expectedTokyo]);
  });
});
