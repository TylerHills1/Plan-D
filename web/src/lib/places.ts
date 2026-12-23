import type { GeocodeResult, PlaceView } from '@plan-d/shared';
import { api } from '../api/endpoints';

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
