export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface FlightArc {
  id: string;
  from: GeoPoint;
  to: GeoPoint;
}

export interface FlightArcFeature {
  type: 'Feature';
  properties: { id: string };
  geometry: { type: 'MultiLineString'; coordinates: [number, number][][] };
}

export interface FlightArcCollection {
  type: 'FeatureCollection';
  features: FlightArcFeature[];
}

const DEG = Math.PI / 180;
const ARC_STEPS = 64;

type Vector = [number, number, number];

function toVector(point: GeoPoint): Vector {
  const lat = point.lat * DEG;
  const lng = point.lng * DEG;
  return [Math.cos(lat) * Math.cos(lng), Math.cos(lat) * Math.sin(lng), Math.sin(lat)];
}

function toLngLat([x, y, z]: Vector): [number, number] {
  return [Math.atan2(y, x) / DEG, Math.atan2(z, Math.hypot(x, y)) / DEG];
}

/**
 * Points along the great circle from `from` to `to`, as [lng, lat] pairs. Spherical linear
 * interpolation gives the curve. The line is split where it crosses the antimeridian, so
 * routes such as Tokyo to Los Angeles do not draw across the whole map.
 */
export function greatCircleSegments(from: GeoPoint, to: GeoPoint, steps = ARC_STEPS): [number, number][][] {
  const a = toVector(from);
  const b = toVector(to);
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);

  if (omega < 1e-9 || Math.PI - omega < 1e-9) {
    return [[[from.lng, from.lat], [to.lng, to.lat]]];
  }

  const sinOmega = Math.sin(omega);
  const segments: [number, number][][] = [];
  let current: [number, number][] = [];
  let previous: [number, number] | null = null;

  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const wa = Math.sin((1 - t) * omega) / sinOmega;
    const wb = Math.sin(t * omega) / sinOmega;
    const point = toLngLat([
      wa * a[0] + wb * b[0],
      wa * a[1] + wb * b[1],
      wa * a[2] + wb * b[2],
    ]);

    if (previous && Math.abs(point[0] - previous[0]) > 180) {
      if (current.length > 1) segments.push(current);
      current = [];
    }
    current.push(point);
    previous = point;
  }

  if (current.length > 1) segments.push(current);
  return segments;
}

/** GeoJSON for the flight arcs, ready for a MapLibre geojson source. */
export function flightArcCollection(arcs: FlightArc[]): FlightArcCollection {
  return {
    type: 'FeatureCollection',
    features: arcs.map((arc) => ({
      type: 'Feature',
      properties: { id: arc.id },
      geometry: { type: 'MultiLineString', coordinates: greatCircleSegments(arc.from, arc.to) },
    })),
  };
}
