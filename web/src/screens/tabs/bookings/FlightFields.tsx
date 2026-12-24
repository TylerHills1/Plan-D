import { useState } from 'react';
import type { PlaceView } from '@plan-d/shared';
import { ErrorText, Field } from '../../../components/ui';
import { messageOf } from '../../../api/client';
import { flightInfo } from '../../../lib/flights';
import { savePlaceFromAirport } from '../../../lib/places';
import { FlightAirportField } from './FlightAirportField';

interface FlightFieldsProps {
  flightNumber: string;
  onFlightNumberChange: (value: string) => void;
  departure: PlaceView | null;
  onDepartureChange: (place: PlaceView | null) => void;
  arrival: PlaceView | null;
  onArrivalChange: (place: PlaceView | null) => void;
}

/** Flight-only inputs. The airline badge and known route update as the flight number is typed. */
export function FlightFields({
  flightNumber,
  onFlightNumberChange,
  departure,
  onDepartureChange,
  arrival,
  onArrivalChange,
}: FlightFieldsProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const info = flightInfo(flightNumber);
  const route = info?.route ?? null;

  async function useBoth() {
    if (!route) return;
    setBusy(true);
    setError(null);
    try {
      const [from, to] = await Promise.all([
        departure ?? savePlaceFromAirport(route.from),
        arrival ?? savePlaceFromAirport(route.to),
      ]);
      onDepartureChange(from);
      onArrivalChange(to);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <Field
          label="Flight number"
          placeholder="e.g. QF79"
          value={flightNumber}
          maxLength={10}
          onChange={(event) => onFlightNumberChange(event.target.value.toUpperCase())}
        />
        {info ? (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent ring-1 ring-accent/30">
              {info.airlineName}
            </span>
            <span className="font-mono font-semibold">{info.code}</span>
            {route && (
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                Known route <span className="font-mono font-semibold text-ink">{route.from} → {route.to}</span>
                {(!departure || !arrival) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void useBoth()}
                    className="min-h-9 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent ring-1 ring-accent/30 disabled:opacity-50"
                  >
                    {busy ? 'Locking in…' : 'Use both'}
                  </button>
                )}
              </span>
            )}
          </p>
        ) : (
          flightNumber.trim() && <p className="text-xs text-muted">Enter a carrier code and number, such as QF79</p>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </div>

      <FlightAirportField
        label="Departure airport"
        value={departure}
        onChange={onDepartureChange}
        suggestedCode={route?.from}
      />
      <FlightAirportField
        label="Arrival airport"
        value={arrival}
        onChange={onArrivalChange}
        suggestedCode={route?.to}
      />
    </div>
  );
}
