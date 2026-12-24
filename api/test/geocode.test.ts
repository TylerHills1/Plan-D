import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../src/lib/crypto';
import { toGeocodeResult } from '../src/lib/geocode';
import { call, setupTrip } from './helpers';

const tokyoItem = {
  lat: '35.6812362',
  lon: '139.7671248',
  boundingbox: ['35.5', '35.9', '139.5', '139.9'] as [string, string, string, string],
  display_name: 'Tokyo, Japan',
  name: 'Tokyo',
  addresstype: 'city',
  osm_type: 'relation',
  osm_id: 1543125,
};

describe('geocode result mapping', () => {
  it('maps a Nominatim item to a result with a [west, south, east, north] bbox', () => {
    expect(toGeocodeResult(tokyoItem)).toEqual({
      name: 'Tokyo',
      displayName: 'Tokyo, Japan',
      level: 'city',
      lat: 35.6812362,
      lng: 139.7671248,
      bbox: [139.5, 35.5, 139.9, 35.9],
      providerRef: 'relation:1543125',
    });
  });

  it('keeps the ISO country code from address details', () => {
    const item = { ...tokyoItem, address: { country_code: 'jp' } };
    expect(toGeocodeResult(item)).toMatchObject({ name: 'Tokyo', countryCode: 'JP' });
  });

  it('keeps the native name from namedetails as localName', () => {
    const item = { ...tokyoItem, namedetails: { name: '東京都', 'name:en': 'Tokyo' } };
    expect(toGeocodeResult(item)).toMatchObject({ name: 'Tokyo', localName: '東京都' });
  });

  it('takes the English name from display_name when only the native name is tagged', () => {
    const item = { ...tokyoItem, name: '東京都', display_name: 'Tokyo, Japan' };
    expect(toGeocodeResult(item)).toMatchObject({ name: 'Tokyo', localName: '東京都' });
  });

  it('maps countries and regions and falls back to venue', () => {
    expect(toGeocodeResult({ ...tokyoItem, addresstype: 'country' })?.level).toBe('country');
    expect(toGeocodeResult({ ...tokyoItem, addresstype: 'state' })?.level).toBe('region');
    expect(toGeocodeResult({ ...tokyoItem, addresstype: 'attraction' })?.level).toBe('venue');
  });

  it('drops items with unusable coordinates', () => {
    expect(toGeocodeResult({ ...tokyoItem, lat: 'nope' })).toBeNull();
  });

  it('returns no bbox when the box is inverted', () => {
    expect(toGeocodeResult({ ...tokyoItem, boundingbox: ['35.9', '35.5', '139.5', '139.9'] })?.bbox).toBeNull();
  });
});

describe('geocode endpoint', () => {
  it('works without a session so trip creation can search destinations', async () => {
    const cached = [
      {
        name: 'Tokyo',
        displayName: 'Tokyo, Japan',
        level: 'city',
        lat: 35.68,
        lng: 139.76,
        bbox: [139.5, 35.5, 139.9, 35.9],
        providerRef: 'relation:1543125',
      },
    ];
    await env.KV.put(`geocode:v3:${await sha256Hex('tokyo')}`, JSON.stringify(cached));

    const res = await call('/api/v1/geocode?q=tokyo');
    expect(res.status).toBe(200);
    expect(res.json.results[0].name).toBe('Tokyo');
  });

  it('rejects very short queries', async () => {
    const trip = await setupTrip();
    const res = await call('/api/v1/geocode?q=t', { token: trip.owner.token });
    expect(res.status).toBe(400);
  });

  it('serves cached results without calling the upstream service', async () => {
    const trip = await setupTrip();
    const cached = [
      {
        name: 'Tokyo',
        displayName: 'Tokyo, Japan',
        level: 'city',
        lat: 35.68,
        lng: 139.76,
        bbox: [139.5, 35.5, 139.9, 35.9],
        providerRef: 'relation:1543125',
      },
    ];
    await env.KV.put(`geocode:v3:${await sha256Hex('tokyo')}`, JSON.stringify(cached));

    const res = await call('/api/v1/geocode?q=Tokyo', { token: trip.owner.token });
    expect(res.status).toBe(200);
    expect(res.json.cached).toBe(true);
    expect(res.json.results[0].providerRef).toBe('relation:1543125');
  });
});
