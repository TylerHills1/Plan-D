export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface JourneyRouteGeoJson {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: Record<string, never>;
    geometry: { type: 'LineString'; coordinates: [number, number][] };
  }>;
}

/** One line through the points in the given (journey) order. Empty when there are fewer than two points. */
export function journeyRouteGeoJson(points: RoutePoint[]): JourneyRouteGeoJson {
  const coordinates = points.map((point): [number, number] => [point.lng, point.lat]);
  return {
    type: 'FeatureCollection',
    features:
      coordinates.length < 2
        ? []
        : [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }],
  };
}
