import { useState, type FormEvent } from 'react';
import {
  placeOptionLabel,
  scheduleError,
  type DestinationView,
  type ItineraryItemView,
  type ItineraryKind,
  type PlaceView,
  type Role,
  type Visibility,
} from '@plan-d/shared';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { Button, ErrorText, Field, Select, Sheet, TextArea } from '../../../components/ui';
import { PlacePicker } from '../PlacePicker';
import { ITINERARY_KIND_LABEL } from '../../../lib/itinerary';

interface ItineraryItemSheetProps {
  tripId: string;
  role: Role;
  destinations: DestinationView[];
  item?: ItineraryItemView;
  onClose: () => void;
  onSaved: () => void;
}

const KINDS = Object.keys(ITINERARY_KIND_LABEL) as ItineraryKind[];

export function ItineraryItemSheet({ tripId, role, destinations, item, onClose, onSaved }: ItineraryItemSheetProps) {
  const canShare = role === 'owner' || role === 'admin';
  const [visibility, setVisibility] = useState<Visibility>(
    item?.visibility ?? (canShare ? 'shared' : 'private'),
  );
  const [kind, setKind] = useState<ItineraryKind>(item?.kind ?? 'activity');
  const [title, setTitle] = useState(item?.title ?? '');
  const [destinationId, setDestinationId] = useState(item?.destinationId ?? '');
  const [place, setPlace] = useState<PlaceView | null>(item?.place ?? null);
  const [dayDate, setDayDate] = useState(item?.dayDate ?? '');
  const [startTime, setStartTime] = useState(item?.startTime ?? '');
  const [endTime, setEndTime] = useState(item?.endTime ?? '');
  const [tz, setTz] = useState(item?.tz ?? '');
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [sourceUrl, setSourceUrl] = useState(item?.sourceUrl ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Add a title');
      return;
    }
    const schedule = {
      dayDate: dayDate || null,
      startTime: startTime || null,
      endTime: endTime || null,
    };
    const problem = scheduleError(schedule);
    if (problem) {
      setError(problem);
      return;
    }

    const body = {
      kind,
      title: trimmedTitle,
      destinationId: destinationId || null,
      placeId: place?.id ?? null,
      ...schedule,
      tz: tz.trim() || null,
      notes: notes.trim() || null,
      sourceUrl: sourceUrl.trim() || null,
    };

    setBusy(true);
    try {
      if (item) await api.updateItineraryItem(tripId, item.id, body);
      else await api.createItineraryItem(tripId, { ...body, visibility });
      onSaved();
      onClose();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title={item ? 'Edit plan item' : 'Add to plan'} onClose={onClose}>
      <form className="flex max-h-[75dvh] flex-col gap-4 overflow-y-auto pr-1" onSubmit={submit}>
        {item ? (
          <p className="text-sm text-ink-muted">
            {item.visibility === 'shared' ? 'Shared plan item' : 'Private to you'}. Visibility cannot be changed later.
          </p>
        ) : canShare ? (
          <div role="radiogroup" aria-label="Visibility" className="flex flex-col gap-2">
            <span className="text-sm font-medium">Who can see this?</span>
            <div className="grid grid-cols-2 gap-2">
              {(['shared', 'private'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={visibility === value}
                  onClick={() => setVisibility(value)}
                  className={`min-h-11 rounded-xl px-3 text-sm font-medium ring-1 transition ${
                    visibility === value
                      ? 'bg-primary text-primary-ink ring-primary'
                      : 'bg-surface text-ink ring-border'
                  }`}
                >
                  {value === 'shared' ? 'Shared plan' : 'Private to me'}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">Only owners and admins can add to the shared plan, so this is private to you.</p>
        )}

        <Select label="Type" value={kind} onChange={(event) => setKind(event.target.value as ItineraryKind)}>
          {KINDS.map((value) => (
            <option key={value} value={value}>
              {ITINERARY_KIND_LABEL[value]}
            </option>
          ))}
        </Select>

        <Field label="Title" value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />

        <Select
          label="Destination (optional)"
          value={destinationId}
          onChange={(event) => setDestinationId(event.target.value)}
        >
          <option value="">No destination</option>
          {destinations.map((destination) => (
            <option key={destination.id} value={destination.id}>
              {placeOptionLabel(destination.place)}
            </option>
          ))}
        </Select>

        <div className="rounded-xl bg-canvas p-3">
          <PlacePicker label="Location (optional)" value={place} onChange={setPlace} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label="Day (optional)" type="date" value={dayDate} onChange={(event) => setDayDate(event.target.value)} />
          </div>
          <Field
            label="Start time"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
          <Field label="End time" type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </div>

        <Field
          label="Time zone (optional)"
          placeholder="e.g. Asia/Tokyo"
          value={tz}
          maxLength={64}
          onChange={(event) => setTz(event.target.value)}
        />

        <TextArea label="Notes (optional)" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} />

        <Field
          label="Source link (optional)"
          type="url"
          placeholder="https://"
          value={sourceUrl}
          onChange={(event) => setSourceUrl(event.target.value)}
        />

        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : item ? 'Save changes' : 'Add to plan'}
        </Button>
      </form>
    </Sheet>
  );
}
