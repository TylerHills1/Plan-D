import { describe, expect, it } from 'vitest';
import type { GeocodeResult } from '@plan-d/shared';
import { frameTripDestination, resolveInitialBbox } from '../src/lib/countryFrame';

const japan: GeocodeResult = {
  name: 'Japan',
  displayName: 'Japan',
  level: 'country',
  countryCode: 'JP',
  lat: 36.2,
  lng: 138.25,
  bbox: [122.9, 24, 145.8, 45.6],
  providerRef: 'relation:382313',
};

const tokyo: [number, number, number, number] = [139.5, 35.5, 139.9, 35.9];

describe('frameTripDestination', () => {
  it('clamps a country whose bbox spans more than 20 degrees around its centre', () => {
    const [west, south, east, north] = frameTripDestination(japan, tokyo);
    expect(west).toBeCloseTo(128.25);
    expect(south).toBeCloseTo(26.2);
    expect(east).toBeCloseTo(148.25);
    expect(north).toBeCloseTo(46.2);
  });

  it('keeps Narita and the chosen city in frame', () => {
    const [west, south, east, north] = frameTripDestination(japan, tokyo);
    const narita = { lng: 140.3929, lat: 35.772 };
    expect(narita.lng).toBeGreaterThanOrEqual(west);
    expect(narita.lng).toBeLessThanOrEqual(east);
    expect(narita.lat).toBeGreaterThanOrEqual(south);
    expect(narita.lat).toBeLessThanOrEqual(north);
    expect(west).toBeLessThanOrEqual(tokyo[0]);
    expect(east).toBeGreaterThanOrEqual(tokyo[2]);
  });

  it('keeps a compact country bbox and extends it to the chosen place', () => {
    const luxembourg: GeocodeResult = {
      ...japan,
      name: 'Luxembourg',
      lat: 49.8,
      lng: 6.13,
      bbox: [5.73, 49.44, 6.53, 50.18],
    };
    const chosen: [number, number, number, number] = [6.0, 49.5, 6.2, 49.7];
    expect(frameTripDestination(luxembourg, chosen)).toEqual([5.73, 49.44, 6.53, 50.18]);
  });

  it('falls back to the chosen bbox when the country is unavailable', () => {
    expect(frameTripDestination(null, tokyo)).toEqual(tokyo);
  });
});

describe('resolveInitialBbox', () => {
  it('keeps the input unchanged without a country code, including a null clear', async () => {
    const env = {} as Parameters<typeof resolveInitialBbox>[0];
    expect(await resolveInitialBbox(env, undefined, tokyo)).toEqual(tokyo);
    expect(await resolveInitialBbox(env, 'JP', null)).toBeNull();
    expect(await resolveInitialBbox(env, 'JP', undefined)).toBeUndefined();
  });
});
