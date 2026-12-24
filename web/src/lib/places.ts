import type { GeocodeResult, PlaceView } from '@plan-d/shared';
import { api } from '../api/endpoints';
import { AIRPORTS } from './flights';

/** Locks in a hinted airport as a shared place, deduplicated by its IATA code. */
export async function savePlaceFromAirport(code: string): Promise<PlaceView> {
  const airport = AIRPORTS[code];
  if (!airport) throw new Error(`No airport data for ${code}`);
  return api.createPlace({
    level: 'venue',
    name: airport.name,
    countryCode: airport.countryCode,
    lat: airport.lat,
    lng: airport.lng,
    providerRef: `iata:${code}`,
  });
}

/** Turns a live geocode result into a reusable global place (deduplicated by providerRef). */
export function savePlaceFromGeocode(result: GeocodeResult): Promise<PlaceView> {
  return api.createPlace({
    level: result.level,
    name: result.name,
    ...(result.localName ? { localName: result.localName } : {}),
    ...(result.countryCode ? { countryCode: result.countryCode } : {}),
    lat: result.lat,
    lng: result.lng,
    ...(result.bbox ? { bbox: result.bbox } : {}),
    providerRef: result.providerRef,
  });
}
