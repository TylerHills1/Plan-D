import type { PlaceView } from '@plan-d/shared';
import { Field } from '../../../components/ui';
import { AIRPORT_SEARCH, flightInfo } from '../../../lib/flights';
import { FlightAirportField, type AirportHint } from './FlightAirportField';

interface FlightFieldsProps {
  flightNumber: string;
  onFlightNumberChange: (value: string) => void;
  departure: PlaceView | null;
  onDepartureChange: (place: PlaceView | null) => void;
  arrival: PlaceView | null;
  onArrivalChange: (place: PlaceView | null) => void;
}

function hintFor(iata: string): AirportHint {
  return { iata, query: AIRPORT_SEARCH[iata] ?? iata };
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
  const info = flightInfo(flightNumber);
  const route = info?.route ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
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
              <span className="text-xs text-muted">
                Known route <span className="font-mono font-semibold text-ink">{route.from} → {route.to}</span>
              </span>
            )}
          </p>
        ) : (
          flightNumber.trim() && <p className="text-xs text-muted">Enter a carrier code and number, such as QF79</p>
        )}
      </div>

      <FlightAirportField
        label="Departure airport"
        value={departure}
        onChange={onDepartureChange}
        hint={route ? hintFor(route.from) : undefined}
      />
      <FlightAirportField
        label="Arrival airport"
        value={arrival}
        onChange={onArrivalChange}
        hint={route ? hintFor(route.to) : undefined}
      />
    </div>
  );
}
