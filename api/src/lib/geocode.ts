import type { Bbox, GeocodeResult, PlaceLevel } from '@plan-d/shared';
import type { Env } from '../env';
import { ApiError } from './errors';
import { searchPhoton } from './photon';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
export const GEOCODE_CACHE_SECONDS = 60 * 60 * 24 * 30;

interface NominatimItem {
  lat: string;
  lon: string;
  /** [south, north, west, east] as strings. */
  boundingbox: [string, string, string, string];
  display_name: string;
  name?: string;
  namedetails?: Record<string, string>;
  addresstype?: string;
  type?: string;
  address?: { country_code?: string };
  osm_type: string;
  osm_id: number;
}

const COUNTRY = new Set(['country']);
const REGION = new Set(['state', 'region', 'province', 'county', 'territory']);
const CITY = new Set(['city', 'town', 'village', 'municipality', 'hamlet', 'suburb', 'locality']);

function levelFor(item: NominatimItem): PlaceLevel {
  const kind = item.addresstype ?? item.type ?? '';
  if (COUNTRY.has(kind)) return 'country';
  if (REGION.has(kind)) return 'region';
  if (CITY.has(kind)) return 'city';
  return 'venue';
}

/** True when the text uses only Latin letters (incl. accents), digits, basic punctuation and spaces. */
function isLatin(text: string): boolean {
  return /^[\u0000-\u024F\u1E00-\u1EFF\u2000-\u206F\s]+$/.test(text);
}

/** Returns null for items with unusable coordinates. */
export function toGeocodeResult(item: NominatimItem): GeocodeResult | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const [south, north, west, east] = item.boundingbox.map(Number) as [number, number, number, number];
  const bbox: Bbox | null =
    [south, north, west, east].every(Number.isFinite) && west < east && south < north
      ? [west, south, east, north]
      : null;

  const native = item.namedetails?.name ?? item.name;
  const displayFirst = item.display_name.split(',')[0]?.trim() || item.display_name;
  const english =
    item.namedetails?.['name:en'] || (item.name && isLatin(item.name) ? item.name : '') || displayFirst;
  const countryCode = item.address?.country_code?.toUpperCase();

  return {
    name: english,
    ...(native && native !== english ? { localName: native } : {}),
    ...(countryCode ? { countryCode } : {}),
    displayName: item.display_name,
    level: levelFor(item),
    lat,
    lng,
    bbox,
    providerRef: `${item.osm_type}:${item.osm_id}`,
  };
}

export async function searchNominatim(env: Env, query: string): Promise<GeocodeResult[]> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '8');
  url.searchParams.set('namedetails', '1');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'en');

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': env.GEOCODE_USER_AGENT, Accept: 'application/json' },
    });
  } catch {
    throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');
  }
  if (!res.ok) throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');

  const items: unknown = await res.json().catch(() => null);
  if (!Array.isArray(items)) throw new ApiError(502, 'geocode_unavailable', 'Place search is unavailable right now');
  return (items as NominatimItem[])
    .map(toGeocodeResult)
    .filter((result): result is GeocodeResult => result !== null);
}

/** Country-level result for a code, used to frame a trip's initial map view. Returns null on any failure. */
export async function lookupCountry(env: Env, countryCode: string): Promise<GeocodeResult | null> {
  const code = countryCode.toLowerCase();
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set('q', code);
  url.searchParams.set('countrycodes', code);
  url.searchParams.set('featuretype', 'country');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'en');

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': env.GEOCODE_USER_AGENT, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const items: unknown = await res.json().catch(() => null);
    if (!Array.isArray(items)) return null;
    return (
      (items as NominatimItem[])
        .map(toGeocodeResult)
        .find((result): result is GeocodeResult => result !== null && result.level === 'country') ?? null
    );
  } catch {
    return null;
  }
}

/** Nominatim first; Photon when Nominatim is blocked, rate-limited, or returns nothing. */
export async function searchGeocoder(env: Env, query: string): Promise<GeocodeResult[]> {
  let nominatimError: unknown = null;
  try {
    const results = await searchNominatim(env, query);
    if (results.length > 0) return results;
  } catch (err) {
    nominatimError = err;
  }

  try {
    return await searchPhoton(env, query);
  } catch (photonError) {
    if (nominatimError) throw nominatimError;
    if (photonError instanceof ApiError) return [];
    throw photonError;
  }
}
