import { useState } from 'react';
import { placeOptionLabel, type GeocodeResult, type PlaceView } from '@plan-d/shared';
import { Button } from '../../components/ui';
import { PlaceSearchBox } from '../../components/PlaceSearchBox';
import { savePlaceFromGeocode } from '../../lib/places';

interface PlacePickerProps {
  label: string;
  value: PlaceView | null;
  onChange: (place: PlaceView | null) => void | Promise<void>;
}

export function PlacePicker({ label, value, onChange }: PlacePickerProps) {
  const [open, setOpen] = useState(false);

  async function pick(result: GeocodeResult) {
    const place = await savePlaceFromGeocode(result);
    await onChange(place);
    setOpen(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-ink-muted">{label}</p>
          <p className="font-medium">{value ? placeOptionLabel(value) : 'Not set'}</p>
        </div>
        <div className="flex gap-1">
          {value && (
            <Button variant="ghost" className="min-h-9 px-3" onClick={() => void onChange(null)}>
              Clear
            </Button>
          )}
          <Button variant="secondary" className="min-h-9 px-3" onClick={() => setOpen((current) => !current)}>
            {open ? 'Close' : value ? 'Change' : 'Set'}
          </Button>
        </div>
      </div>
      {open && (
        <div className="rounded-xl bg-canvas p-3">
          <PlaceSearchBox placeholder="Search a city, airport or place" onPick={pick} />
        </div>
      )}
    </div>
  );
}
