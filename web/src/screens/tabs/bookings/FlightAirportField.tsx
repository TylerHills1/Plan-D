import { useState } from 'react';
import { placeOptionLabel, type GeocodeResult, type PlaceView } from '@plan-d/shared';
import { Button, ErrorText } from '../../../components/ui';
import { PlaceSearchBox } from '../../../components/PlaceSearchBox';
import { messageOf } from '../../../api/client';
import { AIRPORTS } from '../../../lib/flights';
import { savePlaceFromAirport, savePlaceFromGeocode } from '../../../lib/places';

interface FlightAirportFieldProps {
  label: string;
  value: PlaceView | null;
  onChange: (place: PlaceView | null) => void;
  suggestedCode?: string;
}

/** Airport picker. A suggested airport locks in with one tap. Search stays as the fallback. */
export function FlightAirportField({ label, value, onChange, suggestedCode }: FlightAirportFieldProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggested = suggestedCode ? AIRPORTS[suggestedCode] : undefined;

  async function useSuggested() {
    if (!suggestedCode) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await savePlaceFromAirport(suggestedCode));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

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
          Change
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2 rounded-xl bg-canvas p-3">
      <p className="text-sm text-muted">{label}</p>
      {suggestedCode && suggested && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void useSuggested()}
          className="min-h-9 max-w-full self-start break-words rounded-full bg-accent-soft px-3 py-1 text-left text-xs font-medium text-accent ring-1 ring-accent/30 disabled:opacity-50"
        >
          {busy ? 'Locking in…' : `Use ${suggestedCode} · ${suggested.name}`}
        </button>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      <PlaceSearchBox placeholder={`Search ${label.toLowerCase()}`} onPick={pick} />
    </div>
  );
}
