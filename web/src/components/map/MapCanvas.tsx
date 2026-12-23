import { useEffect, useRef, useState } from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
  type Map as MapType,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  OVERVIEW_MAX_ZOOM,
  type Bbox,
  type CameraPlan,
  type JourneyRouteGeoJson,
} from '@plan-d/shared';
import type { FlightArcCollection } from '../../lib/geo/arc';

setWorkerUrl(mapWorkerUrl);

export type MapMode = 'explore' | 'navigation';

export type MapMarkerKind = 'destination' | 'suggestion' | 'shared' | 'private' | 'booking' | 'stay';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** English name shown beneath the native-script label. */
  subLabel?: string | null;
  kind?: MapMarkerKind;
  /** Journey step number, shown as a badge on destination markers. */
  step?: number;
  /** Sharing scope, used to colour stay pins. */
  sharing?: 'shared' | 'private';
}

export interface MapPadding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MapStartingPlace {
  centerLat: number;
  centerLng: number;
  bbox?: Bbox | null;
}

const STARTING_PLACE_MAX_BBOX_DEGREES = 2.5;
const STARTING_PLACE_CITY_ZOOM = 10.5;
const STARTING_PLACE_MAX_ZOOM = 12;

function isOversizedBbox(bbox: Bbox): boolean {
  return (
    bbox[2] - bbox[0] > STARTING_PLACE_MAX_BBOX_DEGREES ||
    bbox[3] - bbox[1] > STARTING_PLACE_MAX_BBOX_DEGREES
  );
}

type MarkerStyle = { idle: string; active: string; glyph: GlyphKind };
type GlyphKind = 'idea' | 'plan' | 'private' | 'booking' | 'stay';

const STAY_STYLES: Record<'shared' | 'private', MarkerStyle> = {
  shared: {
    idle: 'border-[#e0b44a]/60 bg-[#fdf6dc] text-[#8a6100]',
    active: 'border-transparent bg-[#d89b1d] text-white',
    glyph: 'stay',
  },
  private: {
    idle: 'border-[#b8bec6] bg-[#f1f3f5] text-[#5b6470]',
    active: 'border-transparent bg-[#6b7280] text-white',
    glyph: 'stay',
  },
};

const MARKER_STYLES: Record<Exclude<MapMarkerKind, 'destination' | 'stay'>, MarkerStyle> = {
  suggestion: {
    idle: 'border-[#d9a05b]/45 bg-[#fbf3e4] text-[#8a4b08]',
    active: 'border-transparent bg-[#b45309] text-white',
    glyph: 'idea',
  },
  shared: {
    idle: 'border-accent/20 bg-accent-soft text-accent',
    active: 'border-transparent bg-accent text-white',
    glyph: 'plan',
  },
  private: {
    idle: 'border-[#c4b5fd]/55 bg-[#f1edf9] text-[#4c1d95]',
    active: 'border-transparent bg-[#5b21b6] text-white',
    glyph: 'private',
  },
  booking: {
    idle: 'border-[#7dd3fc]/55 bg-[#eaf3f8] text-[#0c4a6e]',
    active: 'border-transparent bg-[#0369a1] text-white',
    glyph: 'booking',
  },
};

const GLYPH_PATHS: Record<GlyphKind, string> = {
  idea: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  plan: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  private:
    '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  booking:
    '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  stay: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
};

function glyphSvg(kind: GlyphKind): string {
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH_PATHS[kind]}</svg>`;
}

interface MapCanvasProps {
  mode: MapMode;
  mapStyle: MapStyleId;
  plan: CameraPlan;
  markers: MapMarker[];
  /** Journey line through the destinations, in step order. */
  route: JourneyRouteGeoJson;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  padding: MapPadding;
  showRoute?: boolean;
  /** Dashed great-circle flight arcs. Pass an empty collection to hide them. */
  arcs: FlightArcCollection;
  startingPlace?: MapStartingPlace | null;
}

export type MapStyleId = 'minimal' | 'satellite' | 'streets';

const SATELLITE_TEXT_PAINT = {
  'text-color': '#FFFFFF',
  'text-halo-color': '#17231d',
  'text-halo-width': 1.5,
  'text-halo-blur': 0.5,
};

const MAP_STYLES: Record<MapStyleId, string | StyleSpecification> = {
  minimal: 'https://tiles.openfreemap.org/styles/positron',
  streets: 'https://tiles.openfreemap.org/styles/liberty',
  satellite: {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      'esri-world-imagery': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: 'Tiles © Esri, Maxar, Earthstar Geographics, and the GIS User Community',
      },
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      { id: 'esri-world-imagery', type: 'raster', source: 'esri-world-imagery' },
      {
        id: 'sat-label-city',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 3,
        filter: ['all', ['==', ['get', 'class'], 'city'], ['!=', ['get', 'capital'], 2]],
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 15, 12, 20],
          'text-max-width': 8,
        },
        paint: SATELLITE_TEXT_PAINT,
      },
      {
        id: 'sat-label-town',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 6,
        filter: ['==', ['get', 'class'], 'town'],
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 7, 11, 11, 14],
          'text-max-width': 8,
        },
        paint: SATELLITE_TEXT_PAINT,
      },
      {
        id: 'sat-label-neighbourhood',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        minzoom: 11,
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'neighbourhood', 'quarter', 'village']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11, 14, 13],
          'text-max-width': 7,
        },
        paint: SATELLITE_TEXT_PAINT,
      },
      {
        id: 'sat-label-airport',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'aerodrome_label',
        minzoom: 10,
        filter: ['has', 'iata'],
        layout: {
          'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-anchor': 'top',
          'text-offset': [0, 0.6],
          'text-size': 12,
          'text-max-width': 9,
          'text-optional': true,
        },
        paint: SATELLITE_TEXT_PAINT,
      },
    ],
  },
};

/** Warm editorial palette for Minimal. Layer IDs come from OpenFreeMap's Positron style. */
const MINIMAL_PALETTE: Array<{
  ids: string[];
  property: 'background-color' | 'fill-color' | 'line-color';
  color: string;
}> = [
  { ids: ['background'], property: 'background-color', color: '#F6F3EC' },
  { ids: ['park', 'landcover_wood'], property: 'fill-color', color: '#DCEAD6' },
  { ids: ['water'], property: 'fill-color', color: '#C8E2F8' },
  { ids: ['waterway'], property: 'line-color', color: '#C8E2F8' },
  {
    ids: [
      'highway_path',
      'highway_minor',
      'highway_major_inner',
      'highway_major_subtle',
      'highway_motorway_inner',
      'highway_motorway_subtle',
      'highway_motorway_bridge_inner',
      'tunnel_motorway_inner',
    ],
    property: 'line-color',
    color: '#FFFFFF',
  },
  {
    ids: [
      'highway_major_casing',
      'highway_motorway_casing',
      'highway_motorway_bridge_casing',
      'tunnel_motorway_casing',
    ],
    property: 'line-color',
    color: '#E5DFD3',
  },
];
const MINIMAL_SCRUB_LAYER = 'landcover_grass_scrub';
const TERRAIN_TILES = ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'];
const BUILDINGS_LAYER = 'building-3d';
const ROUTE_SOURCE = 'journey-route';
const ROUTE_CASING_LAYER = 'journey-route-casing';
const ROUTE_SOLID_LAYER = 'journey-route-solid';
const ROUTE_DASHED_LAYER = 'journey-route-dashed';
const ROUTE_COLOR = '#C85A32';
const ARC_SOURCE = 'flight-arcs';
const ARC_LAYER = 'flight-arcs-dashed';
const ARC_COLOR = '#0369a1';

function pitchFor(mode: MapMode, stage: CameraPlan['stage']): number {
  if (mode === 'navigation') return 0;
  return stage === 4 ? 60 : 45;
}

function toBounds(bbox: Bbox): [[number, number], [number, number]] {
  return [
    [bbox[0], bbox[1]],
    [bbox[2], bbox[3]],
  ];
}

/** MapLibre opens compact attribution on wide viewports; force it to start as just the (i) button. */
function collapseAttribution(map: MapType): void {
  const control = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
  if (!control) return;
  control.removeAttribute('open');
  control.classList.remove('maplibregl-compact-show');
}

/** Keeps camera padding useful even when the sheet occupies most of a short viewport. */
function effectivePadding(map: MapType, padding: MapPadding): MapPadding {
  const height = map.getContainer().clientHeight;
  return {
    top: Math.min(padding.top, Math.max(72, height * 0.28)),
    bottom: Math.min(padding.bottom, Math.max(140, height * 0.62)),
    left: padding.left,
    right: padding.right,
  };
}

function createMarkerElement(item: MapMarker, selected: boolean): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.setAttribute(
    'aria-label',
    item.subLabel ? `Show ${item.label} (${item.subLabel})` : `Show ${item.label}`,
  );
  element.style.zIndex = selected ? '20' : '10';

  const kind = item.kind ?? 'destination';

  if (kind === 'destination') {
    element.className = 'flex h-8 w-8 items-center justify-center';

    const disc = document.createElement('span');
    disc.className = `flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white font-mono text-[12px] font-bold tabular-nums shadow-[0_6px_16px_-6px_rgba(17,24,39,0.5)] transition ${
      selected ? 'bg-terracotta text-white' : 'bg-accent text-white'
    }`;
    disc.textContent = String(item.step ?? '•');

    const chip = document.createElement('span');
    chip.className = `absolute left-full top-1/2 ml-1.5 flex -translate-y-1/2 flex-col rounded-2xl border px-2.5 py-1 text-left shadow-card transition ${
      selected ? 'border-terracotta bg-terracotta text-white' : 'border-line bg-white/95 text-ink'
    }`;

    const primary = document.createElement('span');
    primary.className = 'whitespace-nowrap text-[11.5px] font-bold leading-tight';
    primary.textContent = item.label;
    chip.append(primary);

    if (item.subLabel) {
      const sub = document.createElement('span');
      sub.className = `whitespace-nowrap text-[9.5px] font-medium leading-tight ${
        selected ? 'text-white/80' : 'text-muted'
      }`;
      sub.textContent = item.subLabel;
      chip.append(sub);
    }

    element.append(disc, chip);
    return element;
  }

  const style = kind === 'stay' ? STAY_STYLES[item.sharing ?? 'shared'] : MARKER_STYLES[kind];
  element.className = `flex h-7 w-7 items-center justify-center rounded-full border shadow-[0_5px_14px_-6px_rgba(17,24,39,0.5)] transition ${
    selected ? style.active : style.idle
  }`;

  const glyph = document.createElement('span');
  glyph.className = 'flex';
  glyph.innerHTML = glyphSvg(style.glyph);
  element.append(glyph);

  if (selected) {
    const chip = document.createElement('span');
    chip.className = `absolute left-full top-1/2 ml-1.5 flex -translate-y-1/2 flex-col rounded-2xl border px-2.5 py-1 text-left shadow-card ${style.active}`;

    const primary = document.createElement('span');
    primary.className = 'whitespace-nowrap text-[11.5px] font-bold leading-tight';
    primary.textContent = item.label;
    chip.append(primary);

    if (item.subLabel) {
      const sub = document.createElement('span');
      sub.className = 'whitespace-nowrap text-[9.5px] font-medium leading-tight text-white/80';
      sub.textContent = item.subLabel;
      chip.append(sub);
    }

    element.append(chip);
  }

  return element;
}

function applyMinimalPalette(map: MapType): void {
  for (const { ids, property, color } of MINIMAL_PALETTE) {
    for (const id of ids) {
      if (map.getLayer(id)) map.setPaintProperty(id, property, color);
    }
  }
  if (!map.getLayer(MINIMAL_SCRUB_LAYER) && map.getLayer('waterway')) {
    map.addLayer(
      {
        id: MINIMAL_SCRUB_LAYER,
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        minzoom: 8,
        filter: ['in', ['get', 'class'], ['literal', ['grass', 'scrub']]],
        paint: { 'fill-color': '#DCEAD6', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 11, 0.9] },
      },
      'waterway',
    );
  }
}

/** Adds trip sources and layers. Must run again after every style change, because setStyle drops them. */
function addTripLayers(map: MapType, route: JourneyRouteGeoJson, arcs: FlightArcCollection): void {
  map.addSource('terrain-dem', {
    type: 'raster-dem',
    tiles: TERRAIN_TILES,
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 14,
  });
  map.addSource(ROUTE_SOURCE, { type: 'geojson', data: route });
  map.addLayer({
    id: ROUTE_CASING_LAYER,
    type: 'line',
    source: ROUTE_SOURCE,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.95 },
  });
  map.addLayer({
    id: ROUTE_SOLID_LAYER,
    type: 'line',
    source: ROUTE_SOURCE,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ROUTE_COLOR, 'line-width': 3.5 },
  });
  map.addLayer({
    id: ROUTE_DASHED_LAYER,
    type: 'line',
    source: ROUTE_SOURCE,
    layout: { 'line-cap': 'butt', 'line-join': 'round', visibility: 'none' },
    paint: { 'line-color': ROUTE_COLOR, 'line-width': 3.5, 'line-dasharray': [2, 1.5] },
  });
  map.addSource(ARC_SOURCE, { type: 'geojson', data: arcs });
  map.addLayer({
    id: ARC_LAYER,
    type: 'line',
    source: ARC_SOURCE,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ARC_COLOR, 'line-width': 2, 'line-opacity': 0.9, 'line-dasharray': [2, 2] },
  });
}

/** Applies terrain, building and route visibility for the current mode. */
function applyModeLayers(map: MapType, mode: MapMode, showRoute: boolean): void {
  const explore = mode === 'explore';
  const terrainReady = Boolean(map.getSource('terrain-dem'));
  map.setTerrain(explore && terrainReady ? { source: 'terrain-dem', exaggeration: 1.2 } : null);
  if (map.getLayer(BUILDINGS_LAYER)) {
    map.setLayoutProperty(BUILDINGS_LAYER, 'visibility', explore ? 'visible' : 'none');
  }
  map.setLayoutProperty(ROUTE_SOLID_LAYER, 'visibility', explore && showRoute ? 'visible' : 'none');
  map.setLayoutProperty(ROUTE_DASHED_LAYER, 'visibility', !explore && showRoute ? 'visible' : 'none');
}

/** One MapLibre instance. Modes change camera and layers only; the style is switched via mapStyle. */
export function MapCanvas({
  mode,
  mapStyle,
  plan,
  markers,
  route,
  selectedId,
  onSelect,
  padding,
  showRoute = true,
  arcs,
  startingPlace = null,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapType | null>(null);
  const markerObjects = useRef<Marker[]>([]);
  const lastPlanRef = useRef<CameraPlan | null>(null);
  const modeRef = useRef(mode);
  const planRef = useRef(plan);
  const onSelectRef = useRef(onSelect);
  modeRef.current = mode;
  planRef.current = plan;
  onSelectRef.current = onSelect;
  const routeRef = useRef(route);
  const arcsRef = useRef(arcs);
  const showRouteRef = useRef(showRoute);
  const appliedStyleRef = useRef<MapStyleId>(mapStyle);
  routeRef.current = route;
  arcsRef.current = arcs;
  showRouteRef.current = showRoute;

  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    lastPlanRef.current = null;
    const map = new MapLibreMap({
      container,
      style: MAP_STYLES[appliedStyleRef.current],
      center: [0, 20],
      zoom: 1.5,
      pitch: 0,
      attributionControl: false,
    });
    map.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right');

    const handleBackgroundClick = () => onSelectRef.current(null);
    map.on('click', handleBackgroundClick);

    map.on('style.load', () => {
      if (appliedStyleRef.current === 'minimal') applyMinimalPalette(map);
      addTripLayers(map, routeRef.current, arcsRef.current);
      applyModeLayers(map, modeRef.current, showRouteRef.current);
    });
    map.once('load', () => {
      map.resize();
      collapseAttribution(map);
      map.once('idle', () => collapseAttribution(map));
      setReady(true);
    });

    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container);
    mapRef.current = map;

    return () => {
      observer.disconnect();
      map.off('click', handleBackgroundClick);
      markerObjects.current.forEach((marker) => marker.remove());
      markerObjects.current = [];
      map.remove();
      mapRef.current = null;
      lastPlanRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || appliedStyleRef.current === mapStyle) return;
    appliedStyleRef.current = mapStyle;
    map.setStyle(MAP_STYLES[mapStyle], { diff: false });
  }, [mapStyle, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    applyModeLayers(map, mode, showRoute);
    map.easeTo({ pitch: pitchFor(mode, planRef.current.stage), duration: 600 });
  }, [mode, ready, showRoute]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource(ROUTE_SOURCE) as GeoJSONSource | undefined)?.setData(route);
  }, [route, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource(ARC_SOURCE) as GeoJSONSource | undefined)?.setData(arcs);
  }, [arcs, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const cameraPad = effectivePadding(map, padding);
    const planChanged = lastPlanRef.current !== plan;
    lastPlanRef.current = plan;
    const pitch = pitchFor(modeRef.current, plan.stage);

    if (!planChanged) {
      // Sheet or card moved: shift the visible centre without changing zoom.
      map.easeTo({ padding: cameraPad, duration: 320 });
      return;
    }

    if (plan.stage === 4) {
      map.flyTo({
        center: [plan.target.lng, plan.target.lat],
        zoom: 14,
        pitch,
        bearing: modeRef.current === 'explore' ? map.getBearing() : 0,
        speed: 1.2,
        padding: cameraPad,
      });
    } else if (plan.stage === 1) {
      const bbox = startingPlace ? startingPlace.bbox ?? null : plan.bounds;
      const center: [number, number] | null = startingPlace
        ? [startingPlace.centerLng, startingPlace.centerLat]
        : plan.bounds
          ? [(plan.bounds[0] + plan.bounds[2]) / 2, (plan.bounds[1] + plan.bounds[3]) / 2]
          : null;

      if (!bbox || isOversizedBbox(bbox)) {
        // Administrative boundaries such as Tokyo include distant islands; fitBounds would
        // zoom out over the ocean, so centre on the place itself at city zoom instead.
        if (center) {
          map.flyTo({
            center,
            zoom: STARTING_PLACE_CITY_ZOOM,
            pitch,
            bearing: 0,
            speed: 1.2,
            padding: cameraPad,
            duration: 1200,
          });
        }
      } else {
        map.fitBounds(toBounds(bbox), {
          padding: cameraPad,
          maxZoom: STARTING_PLACE_MAX_ZOOM,
          pitch,
          bearing: 0,
          duration: 1200,
        });
      }
    } else if (plan.bounds) {
      map.fitBounds(toBounds(plan.bounds), {
        padding: cameraPad,
        maxZoom: OVERVIEW_MAX_ZOOM,
        pitch,
        bearing: 0,
        duration: 1200,
      });
    }
  }, [plan, padding, ready, startingPlace]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markerObjects.current.forEach((marker) => marker.remove());
    markerObjects.current = markers.map((item) => {
      const selected = item.id === selectedId;
      const element = createMarkerElement(item, selected);
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        // Tapping the active pin again clears selection and restores the trip overview.
        onSelectRef.current(selected ? null : item.id);
      });
      return new Marker({ element, anchor: 'center' }).setLngLat([item.lng, item.lat]).addTo(map);
    });
  }, [markers, selectedId, ready]);

  return <div ref={containerRef} className="h-full w-full" />;
}
