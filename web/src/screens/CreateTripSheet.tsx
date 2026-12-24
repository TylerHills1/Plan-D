import { useRef, useState, type FormEvent } from 'react';
import { pointBbox, tripDateOrderError, type GeocodeResult } from '@plan-d/shared';
import { api } from '../api/endpoints';
import { messageOf } from '../api/client';
import { setSession, useSession } from '../lib/session';
import { navigate } from '../lib/router';
import { savePlaceFromGeocode } from '../lib/places';
import { PlaceSearchBox } from '../components/PlaceSearchBox';
import { Button, ErrorText, Field, Sheet } from '../components/ui';

interface PlacePickerProps {
  label: string;
  placeholder: string;
  value: GeocodeResult | null;
  onPick: (result: GeocodeResult) => void;
  onClear: () => void;
}

function PlacePicker({ label, placeholder, value, onPick, onClear }: PlacePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const nativeName = value?.localName?.trim();
  const showNativeName = Boolean(nativeName && nativeName !== value?.name);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <PlaceSearchBox placeholder={placeholder} onPick={onPick} inputRef={inputRef} />
      {value && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/70 px-3.5 py-2">
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink">{value.name}</span>
            {showNativeName && (
              <span className="block truncate text-xs text-muted">{nativeName}</span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              className="min-h-9 px-2.5 text-xs"
              onClick={() => inputRef.current?.focus()}
            >
              Change
            </Button>
            <Button variant="ghost" className="min-h-9 px-2.5 text-xs" onClick={onClear}>
              Clear
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}

const OVERSIZED_DESTINATION_BBOX_DEGREES = 2.5;
const DESTINATION_FRAME_RADIUS_DEGREES = 0.25;

/** Administrative boundaries can include far-off islands; frame the city centre instead. */
function initialBboxFor(destination: GeocodeResult): [number, number, number, number] {
  const bbox = destination.bbox;
  const oversized =
    !bbox ||
    bbox[2] - bbox[0] > OVERSIZED_DESTINATION_BBOX_DEGREES ||
    bbox[3] - bbox[1] > OVERSIZED_DESTINATION_BBOX_DEGREES;
  return oversized ? pointBbox(destination.lat, destination.lng, DESTINATION_FRAME_RADIUS_DEGREES) : bbox;
}

export function CreateTripSheet({ onClose }: { onClose: () => void }) {
  const session = useSession();
  const [title, setTitle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [destination, setDestination] = useState<GeocodeResult | null>(null);
  const [departure, setDeparture] = useState<GeocodeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dateError = tripDateOrderError(startDate || null, endDate || null);
  const canSubmit =
    title.trim().length > 0 && (session !== null || displayName.trim().length > 0) && !busy && !dateError;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // A place can be saved only once we have a session, so existing users can pass
      // startingPlaceId in the create request; first-time guests still get initialBbox.
      let destinationPlace =
        destination && session ? await savePlaceFromGeocode(destination) : null;

      const res = await api.createTrip({
        title: title.trim(),
        ...(session ? {} : { displayName: displayName.trim() }),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(destinationPlace ? { startingPlaceId: destinationPlace.id } : {}),
        ...(destination ? { initialBbox: initialBboxFor(destination) } : {}),
      });
      if (res.session) setSession(res.session);

      try {
        if (destination && !destinationPlace) {
          destinationPlace = await savePlaceFromGeocode(destination);
        }
        const departurePlace = departure ? await savePlaceFromGeocode(departure) : null;
        const travel: { departurePlaceId?: string; arrivalPlaceId?: string } = {};
        if (departurePlace) travel.departurePlaceId = departurePlace.id;
        if (destinationPlace) travel.arrivalPlaceId = destinationPlace.id;
        if (Object.keys(travel).length > 0) {
          await api.updateTravel(res.trip.id, travel);
        }
      } catch {
        // The trip already exists; don't block navigation on optional travel pre-fill.
      }

      onClose();
      navigate(`/trips/${res.trip.id}`);
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  }

  return (
    <Sheet title="New trip" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field
          label="Trip name"
          placeholder="e.g. Summer Europe, Ski Trip, Weekend Away"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
          maxLength={120}
        />
        {!session && (
          <Field
            label="Your name"
            placeholder="How the group knows you"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
          />
        )}
        <PlacePicker
          label="Holiday destination"
          placeholder="Search a country, city or region"
          value={destination}
          onPick={(result) => {
            setDestination(result);
            setError(null);
          }}
          onClear={() => setDestination(null)}
        />
        <PlacePicker
          label="Departing from (optional)"
          placeholder="Search a city, airport or station"
          value={departure}
          onPick={(result) => {
            setDeparture(result);
            setError(null);
          }}
          onClear={() => setDeparture(null)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative block w-full min-w-0 max-w-full">
            <Field
              label="Starts (optional)"
              type="date"
              className={`block w-full min-w-0 max-w-full min-h-[44px] text-base ${startDate ? 'text-ink' : 'text-transparent'}`}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
            {!startDate && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3.5 bottom-0 flex h-11 items-center text-base text-muted"
              >
                Select start date
              </span>
            )}
          </div>
          <div className="relative block w-full min-w-0 max-w-full">
            <Field
              label="Ends (optional)"
              type="date"
              className={`block w-full min-w-0 max-w-full min-h-[44px] text-base ${endDate ? 'text-ink' : 'text-transparent'}`}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
            {!endDate && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3.5 bottom-0 flex h-11 items-center text-base text-muted"
              >
                Select end date
              </span>
            )}
          </div>
        </div>
        {dateError && <ErrorText>{dateError}</ErrorText>}
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={!canSubmit}>
          {busy ? 'Creating…' : 'Create trip'}
        </Button>
      </form>
    </Sheet>
  );
}
