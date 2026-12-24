import { useState } from 'react';
import { placeOptionLabel, type GeocodeResult, type PlaceView } from '@plan-d/shared';
import { Button } from '../../../components/ui';
import { PlaceSearchBox } from '../../../components/PlaceSearchBox';
import { savePlaceFromGeocode } from '../../../lib/places';

export interface AirportHint {
  iata: string;
  query: string;
}

interface FlightAirportFieldProps {
  label: string;
  value: PlaceView | null;
  onChange: (place: PlaceView | null) => void;
  hint?: AirportHint;
}

/** Inline airport search. Picking a result sets the airport in one tap. */
export function FlightAirportField({ label, value, onChange, hint }: FlightAirportFieldProps) {
  const [seed, setSeed] = useState({ text: '', id: 0 });

  async function pick(result: GeocodeResult) {
    onChange(await savePlaceFromGeocode(result));
  }

  if (value) {
    return (
      <div className="flex min-w-0 max-w-full items-center justify-between gap-3 rounded-xl bg-canvas p-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="break-words font-medium">{placeOptionLabel(value)}</p>
        </div>
        <Button variant="ghost" className="min-h-9 px-3" onClick={() => onChange(null)}>
          Clear
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2 rounded-xl bg-canvas p-3">
      <p className="text-sm text-muted">{label}</p>
      {hint && (
        <button
          type="button"
          onClick={() => setSeed((current) => ({ text: hint.query, id: current.id + 1 }))}
          className="self-start rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent ring-1 ring-accent/30"
        >
          Suggested {hint.iata}: {hint.query}
        </button>
      )}
      <PlaceSearchBox
        key={seed.id}
        initialQuery={seed.text}
        placeholder={`Search ${label.toLowerCase()}`}
        onPick={pick}
      />
    </div>
  );
}
