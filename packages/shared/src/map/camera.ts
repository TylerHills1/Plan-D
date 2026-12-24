import type { Bbox, PlaceLevel } from '../types';

export interface MapDestination {
  id: string;
  lat: number;
  lng: number;
  bbox: Bbox | null;
}

export type CameraPlan =
  | { stage: 1; bounds: Bbox | null }
  | { stage: 2; bounds: Bbox }
  | { stage: 3; bounds: Bbox }
  | { stage: 4; target: MapDestination };

/** Bboxes wider or taller than this are oversized administrative areas, not a town or resort. */
export const OVERSIZED_BBOX_DEGREES = 1.5;
/** Half-width of the local box used in place of an oversized bbox. */
export const LOCAL_REGION_RADIUS_DEGREES = 0.25;
/** Overview framing (stages 1 to 3). Bottom is larger to clear the destinations drawer. */
export const OVERVIEW_PADDING = { top: 48, left: 36, right: 36, bottom: 220 } as const;
export const OVERVIEW_MAX_ZOOM = 11;

/** Small box around a point, used when a place has no bounding box. */
export function pointBbox(lat: number, lng: number, radiusDegrees = 0.1): Bbox {
  return [lng - radiusDegrees, lat - radiusDegrees, lng + radiusDegrees, lat + radiusDegrees];
}

/** Keeps regional bboxes as they are; replaces oversized ones with a local box around the place. */
export function frameBbox(bbox: Bbox | null, lat: number, lng: number): Bbox {
  if (!bbox) return pointBbox(lat, lng, LOCAL_REGION_RADIUS_DEGREES);
  const [west, south, east, north] = bbox;
  const oversized = east - west > OVERSIZED_BBOX_DEGREES || north - south > OVERSIZED_BBOX_DEGREES;
  return oversized ? pointBbox(lat, lng, LOCAL_REGION_RADIUS_DEGREES) : bbox;
}

/** Country bboxes spanning more than this on either axis include overseas territory. */
export const COUNTRY_MAX_SPAN_DEGREES = 20;
/** Half-width of the box used around a country centre when its bbox is too wide. */
export const COUNTRY_FRAME_HALF_SPAN_DEGREES = 10;

/**
 * Initial framing for a holiday destination. Countries keep their bbox, clamped to a 20° box
 * around the centre when overseas territory stretches it. Cities and regions use the local box.
 */
export function frameInitialBbox(place: {
  level: PlaceLevel;
  lat: number;
  lng: number;
  bbox: Bbox | null;
}): Bbox {
  if (place.level !== 'country') return frameBbox(place.bbox, place.lat, place.lng);
  const bbox = place.bbox;
  if (bbox && bbox[2] - bbox[0] <= COUNTRY_MAX_SPAN_DEGREES && bbox[3] - bbox[1] <= COUNTRY_MAX_SPAN_DEGREES) {
    return bbox;
  }
  const half = COUNTRY_FRAME_HALF_SPAN_DEGREES;
  return [place.lng - half, place.lat - half, place.lng + half, place.lat + half];
}

export function unionBbox(boxes: Bbox[]): Bbox | null {
  const first = boxes[0];
  if (!first) return null;
  return boxes.slice(1).reduce<Bbox>(
    ([west, south, east, north], [w, s, e, n]) => [
      Math.min(west, w),
      Math.min(south, s),
      Math.max(east, e),
      Math.max(north, n),
    ],
    first,
  );
}

/**
 * Stage 1: no destinations yet, show the trip's starting area.
 * Stage 2: one destination. Stage 3: several destinations, framed together.
 * Stage 4: a selected destination, zoomed in.
 */
export function planCamera(
  initialBbox: Bbox | null,
  destinations: MapDestination[],
  selectedId: string | null,
): CameraPlan {
  const selected = selectedId ? destinations.find((destination) => destination.id === selectedId) : undefined;
  if (selected) return { stage: 4, target: selected };

  if (destinations.length === 0) return { stage: 1, bounds: initialBbox };

  const bounds = unionBbox(
    destinations.map((destination) => frameBbox(destination.bbox, destination.lat, destination.lng)),
  );
  if (!bounds) return { stage: 1, bounds: initialBbox };
  return destinations.length === 1 ? { stage: 2, bounds } : { stage: 3, bounds };
}
