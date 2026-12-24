import { useState } from 'react';
import { placeLabel, placeOptionLabel, type GeocodeResult, type PlaceView } from '@plan-d/shared';
import { PlaneLanding, PlaneTakeoff, Trash2 } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { useLoad } from '../../lib/useLoad';
import { savePlaceFromGeocode } from '../../lib/places';
import { BottomSheet, Button, ErrorText, SettingsRow } from '../../components/ui';
import { PlaceSearchBox } from '../../components/PlaceSearchBox';

type PickerField = 'departure' | 'arrival';

const FIELD_BY_PICKER: Record<PickerField, 'departurePlaceId' | 'arrivalPlaceId'> = {
  departure: 'departurePlaceId',
  arrival: 'arrivalPlaceId',
};

function placeValue(place: PlaceView | null | undefined, loading: boolean): string {
  if (loading) return 'Loading…';
  if (place === undefined) return 'Unavailable';
  if (!place) return 'Not set';
  return placeLabel(place).primary;
}

export function TravelSection({ tripId }: { tripId: string }) {
  const travel = useLoad(() => api.getTravel(tripId), tripId);
  const [picker, setPicker] = useState<PickerField | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const data = travel.data;
  const loading = travel.loading && !data;
  const current =
    picker === 'departure' ? (data?.departure ?? null) : picker === 'arrival' ? (data?.arrival ?? null) : null;

  function openPicker(field: PickerField) {
    setError(null);
    setPicker(field);
  }

  function closePicker() {
    setPicker(null);
    setError(null);
  }

  async function pick(result: GeocodeResult) {
    if (!picker) return;
    const place = await savePlaceFromGeocode(result);
    await api.updateTravel(tripId, { [FIELD_BY_PICKER[picker]]: place.id });
    travel.reload();
    setPicker(null);
  }

  async function clearCurrent() {
    if (!picker) return;
    setBusy(true);
    setError(null);
    try {
      await api.updateTravel(tripId, { [FIELD_BY_PICKER[picker]]: null });
      travel.reload();
      setPicker(null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SettingsRow
        icon={PlaneTakeoff}
        tone="violet"
        label="Leaving from"
        value={placeValue(data?.departure, loading)}
        valueTitle={data?.departure ? placeOptionLabel(data.departure) : undefined}
        onClick={() => openPicker('departure')}
        disabled={!data || busy}
      />
      <SettingsRow
        icon={PlaneLanding}
        tone="terracotta"
        label="Arriving at"
        value={placeValue(data?.arrival, loading)}
        valueTitle={data?.arrival ? placeOptionLabel(data.arrival) : undefined}
        onClick={() => openPicker('arrival')}
        disabled={!data || busy}
      />

      {travel.error && (
        <div className="px-4 py-3">
          <ErrorText>{travel.error}</ErrorText>
        </div>
      )}

      {picker && data && (
        <BottomSheet title={picker === 'departure' ? 'Leaving from' : 'Arriving at'} onClose={closePicker}>
          <div className="flex flex-col gap-4">
            {current && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-canvas/70 px-3.5 py-2.5">
                <span className="min-w-0">
                  <span className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    Current
                  </span>
                  <span className="block truncate text-sm font-semibold text-ink">
                    {placeOptionLabel(current)}
                  </span>
                </span>
                <Button variant="danger" className="px-3" disabled={busy} onClick={() => void clearCurrent()}>
                  <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                  Clear
                </Button>
              </div>
            )}

            {error && <ErrorText>{error}</ErrorText>}
            <PlaceSearchBox placeholder="Search a city, airport or station" onPick={pick} />
          </div>
        </BottomSheet>
      )}
    </>
  );
}
