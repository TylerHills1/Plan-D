import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  journeyRouteGeoJson,
  placeLabel,
  planCamera,
  type DestinationView,
  type MapDestination,
  type PlaceView,
  type TripView,
} from '@plan-d/shared';
import { Box, Map as MapIcon, SlidersHorizontal } from 'lucide-react';
import { api } from '../../api/endpoints';
import { navigate } from '../../lib/router';
import { useLoad } from '../../lib/useLoad';
import { STATUS_LABEL } from '../../lib/suggestions';
import {
  BOOKING_TYPE_LABEL,
  ITINERARY_KIND_LABEL,
  formatBookingTime,
  formatDayHeading,
  formatTimeRange,
} from '../../lib/itinerary';
import { formatDates } from '../../lib/trips';
import { getPreferences } from '../../lib/preferences';
import { flightArcCollection, type FlightArc } from '../../lib/geo/arc';
import {
  MapCanvas,
  type MapMarker,
  type MapMode,
  type MapPadding,
  type MapStyleId,
} from '../../components/map/MapCanvas';
import { ErrorText, SegmentedControl, type SegmentedOption } from '../../components/ui';
import { SelectedPinCard, type SelectedPin } from './map/SelectedPinCard';
import {
  CATEGORY_LAYERS,
  SHARING_LAYERS,
  bookingCategory,
  itineraryCategory,
  sharingOf,
  toggleLayer,
  type CategoryLayer,
  type SharingLayer,
} from './map/mapLayers';

const MODES: SegmentedOption<MapMode>[] = [
  { id: 'explore', label: '3D Explore', icon: <Box size={14} strokeWidth={1.75} aria-hidden="true" /> },
  { id: 'navigation', label: '2D Nav', icon: <MapIcon size={14} strokeWidth={1.75} aria-hidden="true" /> },
];

const MAP_STYLE_OPTIONS: SegmentedOption<MapStyleId>[] = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'streets', label: 'Streets' },
];

const ALL_CATEGORIES = CATEGORY_LAYERS.map((layer) => layer.id);
const ALL_SHARING = SHARING_LAYERS.map((layer) => layer.id);
const PIN_CARD_OFFSET = '356px';
const SHARING_DOT: Record<SharingLayer, string> = { shared: 'bg-amber-400', private: 'bg-slate-400' };

function withPlace<T extends { place: PlaceView | null }>(item: T): item is T & { place: PlaceView } {
  return item.place !== null;
}

function bilingualPlace(place: PlaceView): string {
  const label = placeLabel(place);
  return label.secondary ? `${label.primary} · ${label.secondary}` : label.primary;
}

function LayerChip({
  label,
  count,
  active,
  dot,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[11.5px] font-bold tracking-[-0.005em] transition ${
        active
          ? 'border-primary bg-primary text-primary-ink shadow-[0_8px_18px_-10px_rgba(20,20,19,0.7)]'
          : 'border-border/80 bg-surface/85 text-ink/80 shadow-[0_6px_16px_-10px_rgba(17,24,37,0.25)] backdrop-blur-xl hover:bg-surface'
      }`}
    >
      {dot && <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />}
      {label}
      {count !== undefined && (
        <span className={`font-mono text-[10.5px] font-semibold tabular-nums ${active ? 'text-primary-ink/70' : 'text-ink-muted'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

interface MapTabProps {
  tripId: string;
  trip: TripView;
  homeCurrency: string;
}

export function MapTab({ tripId, trip, homeCurrency }: MapTabProps) {
  const destinations = useLoad(() => api.listDestinations(tripId), tripId);
  const itinerary = useLoad(() => api.listItinerary(tripId), tripId);
  const suggestions = useLoad(() => api.listSuggestions(tripId, {}), tripId);
  const bookings = useLoad(() => api.listBookings(tripId), tripId);

  const [mode, setMode] = useState<MapMode>(() => (getPreferences().defaultMap3d ? 'explore' : 'navigation'));
  const [mapStyle, setMapStyle] = useState<MapStyleId>('minimal');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusedDestinationId, setFocusedDestinationId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Set<CategoryLayer>>(() => new Set(ALL_CATEGORIES));
  const [sharing, setSharing] = useState<Set<SharingLayer>>(() => new Set(ALL_SHARING));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const list = useMemo<DestinationView[]>(() => destinations.data ?? [], [destinations.data]);

  /** The API returns destinations in journey order, so list position is the step number. */
  const route = useMemo(
    () => journeyRouteGeoJson(list.map((item) => ({ lat: item.place.lat, lng: item.place.lng }))),
    [list],
  );

  const bookedSuggestionIds = useMemo(
    () =>
      new Set(
        (bookings.data ?? []).map((booking) => booking.suggestionId).filter((id): id is string => Boolean(id)),
      ),
    [bookings.data],
  );
  /** Every idea with a place that has not been booked. Rejected ideas are left out. */
  const ideaPins = useMemo(
    () =>
      (suggestions.data ?? [])
        .filter((suggestion) => suggestion.status !== 'rejected' && !bookedSuggestionIds.has(suggestion.id))
        .filter(withPlace),
    [suggestions.data, bookedSuggestionIds],
  );
  const bookingPins = useMemo(() => (bookings.data ?? []).filter(withPlace), [bookings.data]);
  const itineraryPins = useMemo(() => (itinerary.data ?? []).filter(withPlace), [itinerary.data]);

  const arcs = useMemo(() => {
    if (!categories.has('travel')) return flightArcCollection([]);
    const flights: FlightArc[] = [];
    for (const booking of bookingPins) {
      if (booking.bookingType !== 'flight' || !booking.arrivalPlace) continue;
      if (!sharing.has(sharingOf(booking.visibility))) continue;
      flights.push({
        id: booking.id,
        from: { lat: booking.place.lat, lng: booking.place.lng },
        to: { lat: booking.arrivalPlace.lat, lng: booking.arrivalPlace.lng },
      });
    }
    return flightArcCollection(flights);
  }, [bookingPins, categories, sharing]);

  function selectMarker(id: string | null) {
    if (id && list.some((item) => item.id === id)) {
      setFocusedDestinationId(id);
    } else if (id === null) {
      setFocusedDestinationId(null);
    }
    setSelectedId(id);
  }

  const plan = useMemo(
    () =>
      planCamera(
        trip.initialBbox,
        list.map<MapDestination>((item) => ({
          id: item.id,
          lat: item.place.lat,
          lng: item.place.lng,
          bbox: item.place.bbox,
        })),
        focusedDestinationId,
      ),
    [trip.initialBbox, list, focusedDestinationId],
  );

  const markers = useMemo<MapMarker[]>(() => {
    const result: MapMarker[] = [];
    const show = (category: CategoryLayer, visibility: Parameters<typeof sharingOf>[0]) =>
      categories.has(category) && sharing.has(sharingOf(visibility));

    if (show('travel', 'shared')) {
      list.forEach((item, index) => {
        const label = placeLabel(item.place);
        result.push({
          id: item.id,
          lat: item.place.lat,
          lng: item.place.lng,
          label: label.primary,
          subLabel: label.secondary,
          kind: 'destination',
          step: index + 1,
        });
      });
    }

    for (const suggestion of ideaPins) {
      if (!show('ideas', 'shared')) break;
      result.push({
        id: `suggestion:${suggestion.id}`,
        lat: suggestion.place.lat,
        lng: suggestion.place.lng,
        label: suggestion.title,
        subLabel: `Idea · ${STATUS_LABEL[suggestion.status]}`,
        kind: 'suggestion',
      });
    }

    for (const booking of bookingPins) {
      if (!show(bookingCategory(booking.bookingType), booking.visibility)) continue;
      const marker = {
        id: `booking:${booking.id}`,
        label: booking.displayTitle,
        subLabel: `Booking · ${BOOKING_TYPE_LABEL[booking.bookingType]}`,
        kind: booking.bookingType === 'stay' ? ('stay' as const) : ('booking' as const),
        sharing: sharingOf(booking.visibility),
      };
      result.push({ ...marker, lat: booking.place.lat, lng: booking.place.lng });
      if (booking.bookingType === 'flight' && booking.arrivalPlace) {
        result.push({ ...marker, lat: booking.arrivalPlace.lat, lng: booking.arrivalPlace.lng });
      }
    }

    for (const item of itineraryPins) {
      if (!show(itineraryCategory(item.kind), item.visibility)) continue;
      const priv = item.visibility === 'private';
      result.push({
        id: `itinerary:${item.id}`,
        lat: item.place.lat,
        lng: item.place.lng,
        label: item.title,
        subLabel: priv ? 'My private plan' : 'Shared plan',
        kind: priv ? 'private' : 'shared',
      });
    }

    return result;
  }, [list, categories, sharing, ideaPins, bookingPins, itineraryPins]);

  useEffect(() => {
    if (selectedId && !markers.some((marker) => marker.id === selectedId)) selectMarker(null);
  }, [markers, selectedId]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryLayer, number> = {
      travel: list.length,
      stays: 0,
      activities: 0,
      food: 0,
      ideas: ideaPins.length,
    };
    for (const booking of bookingPins) counts[bookingCategory(booking.bookingType)] += 1;
    for (const item of itineraryPins) counts[itineraryCategory(item.kind)] += 1;
    return counts;
  }, [list, ideaPins, bookingPins, itineraryPins]);

  const selectedPin = useMemo<SelectedPin | null>(() => {
    if (!selectedId) return null;

    if (selectedId.startsWith('suggestion:')) {
      const id = selectedId.slice('suggestion:'.length);
      const suggestion = ideaPins.find((item) => item.id === id);
      if (!suggestion) return null;
      const destination = list.find((item) => item.id === suggestion.destinationId);
      const details = [
        `Idea · ${STATUS_LABEL[suggestion.status]}`,
        destination ? bilingualPlace(destination.place) : null,
        suggestion.description,
      ].filter((line): line is string => Boolean(line));

      return {
        kind: 'suggestion',
        badge: suggestion.categoryName,
        title: suggestion.title,
        subtitle: bilingualPlace(suggestion.place),
        details,
        price: suggestion.price,
        place: { lat: suggestion.place.lat, lng: suggestion.place.lng },
        actionLabel: 'Open in Ideas',
        onAction: () => navigate(`/trips/${tripId}/ideas`),
      };
    }

    if (selectedId.startsWith('booking:')) {
      const id = selectedId.slice('booking:'.length);
      const booking = bookingPins.find((item) => item.id === id);
      if (!booking) return null;
      const details = [formatBookingTime(booking), booking.provider].filter((line): line is string =>
        Boolean(line),
      );

      return {
        kind: 'booking',
        badge: BOOKING_TYPE_LABEL[booking.bookingType],
        title: booking.displayTitle,
        subtitle: bilingualPlace(booking.place),
        details,
        price: booking.price,
        reference: booking.reference,
        place: { lat: booking.place.lat, lng: booking.place.lng },
        actionLabel: 'Open in Bookings',
        onAction: () => navigate(`/trips/${tripId}/bookings`),
      };
    }

    if (selectedId.startsWith('itinerary:')) {
      const id = selectedId.slice('itinerary:'.length);
      const item = itineraryPins.find((candidate) => candidate.id === id);
      if (!item) return null;
      const day = item.dayDate ? formatDayHeading(item.dayDate) : null;
      const time = formatTimeRange(item.startTime, item.endTime);
      const schedule = [day, time].filter(Boolean).join(' · ');
      const priv = item.visibility === 'private';
      const details = [priv ? 'Private plan' : 'Shared plan', schedule, item.notes].filter(
        (line): line is string => Boolean(line),
      );

      return {
        kind: priv ? 'private' : 'plan',
        badge: ITINERARY_KIND_LABEL[item.kind],
        title: item.title,
        subtitle: bilingualPlace(item.place),
        details,
        price: null,
        place: { lat: item.place.lat, lng: item.place.lng },
        actionLabel: 'Open in Plan',
        onAction: () => navigate(`/trips/${tripId}/itinerary`),
      };
    }

    const destinationIndex = list.findIndex((item) => item.id === selectedId);
    if (destinationIndex >= 0) {
      const item = list[destinationIndex];
      if (!item) return null;
      const label = placeLabel(item.place);
      const stay = item.arriveOn || item.departOn ? formatDates(item.arriveOn, item.departOn) : null;
      const details = [stay, item.place.address].filter((line): line is string => Boolean(line));

      return {
        kind: 'destination',
        badge: `Stop ${destinationIndex + 1}`,
        title: label.primary,
        subtitle: label.secondary,
        details,
        price: null,
        place: { lat: item.place.lat, lng: item.place.lng },
        actionLabel: 'Open in Plan',
        onAction: () => navigate(`/trips/${tripId}/itinerary`),
      };
    }

    return null;
  }, [selectedId, list, ideaPins, bookingPins, itineraryPins, tripId]);

  const pinSelected = selectedPin !== null;
  const showingEverything = categories.size === ALL_CATEGORIES.length && sharing.size === ALL_SHARING.length;
  const activeFilterGroups =
    (categories.size < ALL_CATEGORIES.length ? 1 : 0) + (sharing.size < ALL_SHARING.length ? 1 : 0);

  useEffect(() => {
    if (!filtersOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) setFiltersOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setFiltersOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [filtersOpen]);

  function toggleCategory(id: CategoryLayer) {
    setCategories((current) => toggleLayer(current, ALL_CATEGORIES, id));
  }

  function toggleSharing(id: SharingLayer) {
    setSharing((current) => toggleLayer(current, ALL_SHARING, id));
  }

  function showEverything() {
    setCategories(new Set(ALL_CATEGORIES));
    setSharing(new Set(ALL_SHARING));
  }

  const cameraPadding = useMemo<MapPadding>(
    () => ({ top: 118, bottom: pinSelected ? 356 : 56, left: 36, right: 36 }),
    [pinSelected],
  );

  const workspaceStyle = { '--map-sheet-offset': pinSelected ? PIN_CARD_OFFSET : '0px' } as CSSProperties;

  const loadError =
    [destinations.error, itinerary.error, suggestions.error, bookings.error].filter(Boolean).join(' · ') || null;

  return (
    <div
      className="map-workspace relative h-full w-full overflow-hidden bg-[#dfe7e1]"
      style={workspaceStyle}
    >
      <MapCanvas
        mode={mode}
        mapStyle={mapStyle}
        plan={plan}
        markers={markers}
        route={route}
        selectedId={selectedId}
        onSelect={selectMarker}
        padding={cameraPadding}
        showRoute={categories.has('travel') && sharing.has('shared')}
        arcs={arcs}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-col gap-2 p-3">
        <div ref={filterRef} className="pointer-events-auto relative flex items-center gap-2">
          <SegmentedControl ariaLabel="Map mode" value={mode} onChange={setMode} options={MODES} />
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            onClick={() => setFiltersOpen((open) => !open)}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[11.5px] font-bold tracking-[-0.005em] transition ${
              activeFilterGroups > 0
                ? 'border-primary bg-primary text-primary-ink shadow-[0_8px_18px_-10px_rgba(20,20,19,0.7)]'
                : 'border-border/80 bg-surface/85 text-ink/80 shadow-[0_6px_16px_-10px_rgba(17,24,37,0.25)] backdrop-blur-xl hover:bg-surface'
            }`}
          >
            <SlidersHorizontal size={14} strokeWidth={1.75} aria-hidden="true" />
            Filters
            {activeFilterGroups > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-amber-400 px-1 font-mono text-[10px] font-bold leading-none text-ink tabular-nums">
                {activeFilterGroups}
              </span>
            )}
          </button>

          {filtersOpen && (
            <div
              role="dialog"
              aria-label="Map filters"
              className="absolute right-0 top-full z-50 mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-border/80 bg-surface/95 p-3 shadow-[0_18px_40px_-18px_rgba(17,24,37,0.45)] backdrop-blur-xl"
            >
              <section aria-labelledby="map-filter-style">
                <h3
                  id="map-filter-style"
                  className="mb-2 text-[10.5px] font-bold tracking-[0.08em] text-ink-muted uppercase"
                >
                  Map style
                </h3>
                <SegmentedControl
                  ariaLabel="Map style"
                  value={mapStyle}
                  onChange={setMapStyle}
                  options={MAP_STYLE_OPTIONS}
                />
              </section>

              <section aria-labelledby="map-filter-categories" className="mt-3 border-t border-border/80 pt-3">
                <h3
                  id="map-filter-categories"
                  className="mb-2 text-[10.5px] font-bold tracking-[0.08em] text-ink-muted uppercase"
                >
                  Categories
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <LayerChip label="All" active={showingEverything} onClick={showEverything} />
                  {CATEGORY_LAYERS.map((layer) => (
                    <LayerChip
                      key={layer.id}
                      label={layer.label}
                      count={categoryCounts[layer.id]}
                      active={categories.has(layer.id)}
                      onClick={() => toggleCategory(layer.id)}
                    />
                  ))}
                </div>
              </section>

              <section aria-labelledby="map-filter-visibility" className="mt-3 border-t border-border/80 pt-3">
                <h3
                  id="map-filter-visibility"
                  className="mb-2 text-[10.5px] font-bold tracking-[0.08em] text-ink-muted uppercase"
                >
                  Visibility
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {SHARING_LAYERS.map((layer) => (
                    <LayerChip
                      key={layer.id}
                      label={layer.label}
                      dot={SHARING_DOT[layer.id]}
                      active={sharing.has(layer.id)}
                      onClick={() => toggleSharing(layer.id)}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {loadError && (
          <div className="pointer-events-auto">
            <ErrorText>{loadError}</ErrorText>
          </div>
        )}
      </div>

      {selectedPin && (
        <SelectedPinCard pin={selectedPin} homeCurrency={homeCurrency} onClose={() => selectMarker(null)} />
      )}
    </div>
  );
}
