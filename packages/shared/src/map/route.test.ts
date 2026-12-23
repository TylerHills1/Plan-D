import { describe, expect, it } from 'vitest';
import { journeyRouteGeoJson } from './route';

describe('journeyRouteGeoJson', () => {
  it('draws no line for fewer than two stops', () => {
    expect(journeyRouteGeoJson([]).features).toEqual([]);
    expect(journeyRouteGeoJson([{ lat: 35.6, lng: 139.7 }]).features).toEqual([]);
  });

  it('connects stops in the given order as [lng, lat] coordinates', () => {
    const route = journeyRouteGeoJson([
      { lat: 35.68, lng: 139.76 },
      { lat: 36.7, lng: 137.85 },
      { lat: 34.7, lng: 135.5 },
    ]);
    expect(route.features).toHaveLength(1);
    expect(route.features[0]?.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [139.76, 35.68],
        [137.85, 36.7],
        [135.5, 34.7],
      ],
    });
  });
});
