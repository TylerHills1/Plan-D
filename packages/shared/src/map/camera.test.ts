import { describe, expect, it } from 'vitest';
import {
  LOCAL_REGION_RADIUS_DEGREES,
  OVERVIEW_MAX_ZOOM,
  OVERVIEW_PADDING,
  frameBbox,
  pointBbox,
  planCamera,
  unionBbox,
  type MapDestination,
} from './camera';
import { appleMapsDirectionsUrl, googleMapsDirectionsUrl } from './deeplinks';
import type { Bbox } from '../types';

const japan = [122.9, 24.0, 145.8, 45.6] as const;
const tokyo: MapDestination = { id: 'tokyo', lat: 35.68, lng: 139.76, bbox: [139.5, 35.5, 139.9, 35.9] };
const hakuba: MapDestination = { id: 'hakuba', lat: 36.7, lng: 137.85, bbox: [137.7, 36.6, 138.0, 36.9] };

describe('unionBbox', () => {
  it('returns the outer bounds of several boxes', () => {
    expect(unionBbox([tokyo.bbox!, hakuba.bbox!])).toEqual([137.7, 35.5, 139.9, 36.9]);
  });

  it('returns null for no boxes', () => {
    expect(unionBbox([])).toBeNull();
  });
});

describe('pointBbox', () => {
  it('surrounds a point', () => {
    const [west, south, east, north] = pointBbox(35, 139);
    expect(west).toBeLessThan(139);
    expect(east).toBeGreaterThan(139);
    expect(south).toBeLessThan(35);
    expect(north).toBeGreaterThan(35);
  });
});

describe('frameBbox', () => {
  it('keeps a regional bbox such as a ski resort town', () => {
    expect(frameBbox(hakuba.bbox, hakuba.lat, hakuba.lng)).toEqual(hakuba.bbox);
  });

  it('replaces an oversized administrative bbox with a local box around the place', () => {
    const nationalWide: Bbox = [122.9, 20.4, 153.9, 35.9];
    expect(frameBbox(nationalWide, 35.68, 139.76)).toEqual([
      139.76 - LOCAL_REGION_RADIUS_DEGREES,
      35.68 - LOCAL_REGION_RADIUS_DEGREES,
      139.76 + LOCAL_REGION_RADIUS_DEGREES,
      35.68 + LOCAL_REGION_RADIUS_DEGREES,
    ]);
  });

  it('treats a bbox that is too tall, even if narrow, as oversized', () => {
    const tall: Bbox = [139.5, 20.4, 139.9, 35.9];
    expect(frameBbox(tall, 35.68, 139.76)).toEqual(pointBbox(35.68, 139.76, LOCAL_REGION_RADIUS_DEGREES));
  });

  it('uses a local box when there is no bbox', () => {
    expect(frameBbox(null, 35, 139)).toEqual(pointBbox(35, 139, LOCAL_REGION_RADIUS_DEGREES));
  });
});

describe('overview framing', () => {
  it('uses the mobile padding that clears the bottom drawer', () => {
    expect(OVERVIEW_PADDING).toEqual({ top: 48, left: 36, right: 36, bottom: 220 });
    expect(OVERVIEW_MAX_ZOOM).toBe(11);
  });
});

describe('planCamera', () => {
  it('uses the starting area when there are no destinations (stage 1)', () => {
    expect(planCamera([...japan], [], null)).toEqual({ stage: 1, bounds: [...japan] });
  });

  it('frames the first destination (stage 2)', () => {
    const plan = planCamera([...japan], [tokyo], null);
    expect(plan).toEqual({ stage: 2, bounds: tokyo.bbox });
  });

  it('frames several destinations together without the oversized national extent (stage 3)', () => {
    const wideTokyo: MapDestination = { ...tokyo, bbox: [122.9, 20.4, 153.9, 35.9] };
    const plan = planCamera([...japan], [wideTokyo, hakuba], null);
    expect(plan.stage).toBe(3);
    const bounds = plan.stage === 3 ? plan.bounds : [];
    expect(bounds[0]).toBeCloseTo(137.7);
    expect(bounds[1]).toBeCloseTo(35.43);
    expect(bounds[2]).toBeCloseTo(140.01);
    expect(bounds[3]).toBeCloseTo(36.9);
  });

  it('zooms to the selected destination (stage 4)', () => {
    expect(planCamera([...japan], [tokyo, hakuba], 'hakuba')).toEqual({ stage: 4, target: hakuba });
  });

  it('falls back to the starting area for an unknown selection', () => {
    expect(planCamera([...japan], [tokyo], 'missing').stage).toBe(2);
  });

  it('uses a point box for destinations without bounds', () => {
    const plan = planCamera(null, [{ id: 'x', lat: 35, lng: 139, bbox: null }], null);
    expect(plan.stage).toBe(2);
  });
});

describe('deep links', () => {
  it('builds Google Maps transit directions', () => {
    expect(googleMapsDirectionsUrl({ lat: 35.68, lng: 139.76 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=35.68,139.76&travelmode=transit',
    );
  });

  it('builds Apple Maps directions', () => {
    expect(appleMapsDirectionsUrl({ lat: 35.68, lng: 139.76 })).toBe(
      'https://maps.apple.com/?daddr=35.68,139.76&dirflg=r',
    );
  });
});
