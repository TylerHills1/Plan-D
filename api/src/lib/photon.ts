import type { Bbox, GeocodeResult, PlaceLevel } from '@plan-d/shared';
import type { Env } from '../env';
import { ApiError } from './errors';

const PHOTON_URL = 'https://photon.komoot.io/api/';

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    type?: string;
    name?: string;
    country?: string;
    countrycode?: string;
    state?: string;
    city?: string;
    district?: string;
    /** [minLon, maxLat, maxLon, minLat]. */
    extent?: [number, number, number, number];
  };
}

const OSM_TYPES: Record<string, string> = { N: 'node', W: 'way', R: 'relation' };
const COUNTRY = new Set(['country']);
const REGION = new Set(['state', 'region', 'province', 'county']);
const CITY = new Set(['city', 'town', 'village', 'locality', 'district', 'suburb', 'municipality', 'hamlet']);

function levelFor(type: string | undefined): PlaceLevel {
  if (COUNTRY.has(type ?? '')) return 'country';
  if (REGION.has(type ?? '')) return 'region';
  if (CITY.has(type ?? '')) return 'city';
  return 'venue';
}

/** Maps a Photon GeoJSON feature to a GeocodeResult; returns null when unusable. */
export function toPhotonResult(feature: PhotonFeature): GeocodeResult | null {
  const [lng, lat] = feature.geometry?.coordinates ?? [];
  const props = feature.properties;
  if (!props?.name || typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const osmType = OSM_TYPES[props.osm_type ?? ''];
  if (!osmType || props.osm_id === undefined) return null;

  const extent = props.extent;
  const bbox: Bbox | null =
    extent && extent[0] < extent[2] && extent[3] < extent[1]
      ? [extent[0], extent[3], extent[2], extent[1]]
      : null;

  const parts = [props.name, props.city ?? props.district, props.state, props.country].filter(
    (part): part is string => Boolean(part),
  );

  return {
    name: props.name,
    ...(props.countrycode ? { countryCode: props.countrycode.toUpperCase() } : {}),
    displayName: [...new Set(parts)].join(', '),
    level: levelFor(props.type),
    lat,
    lng,
    bbox,
    providerRef: `${osmType}:${props.osm_id}`,
  };
}

export async function searchPhoton(env: Env, query: string): Promise<GeocodeResult[]> {
  const url = new URL(PHOTON_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '8');
  url.searchParams.set('lang', 'en');

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': env.GEOCODE_USER_AGENT, Accept: 'application/json' },
    });
  } catch {
    throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');
  }
  if (!res.ok) throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');

  const body: unknown = await res.json().catch(() => null);
  const features = (body as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');
  return (features as PhotonFeature[])
    .map(toPhotonResult)
    .filter((result): result is GeocodeResult => result !== null);
}
