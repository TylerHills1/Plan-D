import { useMemo, useState } from 'react';
import {
  groupItinerary,
  placeLabel,
  placeOptionLabel,
  type ItineraryItemView,
  type Role,
} from '@plan-d/shared';
import { MapPinned, Plus } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { AddedBy } from '../../components/AddedBy';
import { Button, ErrorText } from '../../components/ui';
import { navigate } from '../../lib/router';
import { useLoad } from '../../lib/useLoad';
import { formatDayHeading, formatTimeRange, ITINERARY_KIND_LABEL } from '../../lib/itinerary';
import { ItineraryItemSheet } from './itinerary/ItineraryItemSheet';
import { ItineraryCalendar } from './itinerary/ItineraryCalendar';
import { buildCalendarEvents, buildDayIndex, resolveRange } from './itinerary/calendarModel';

interface ItineraryTabProps {
  tripId: string;
  role: Role;
  startDate: string | null;
  endDate: string | null;
}

type SheetState = { mode: 'create' } | { mode: 'edit'; item: ItineraryItemView } | null;

export function ItineraryTab({ tripId, role, startDate, endDate }: ItineraryTabProps) {
  const itinerary = useLoad(() => api.listItinerary(tripId), tripId);
  const destinations = useLoad(() => api.listDestinations(tripId), tripId);
  const bookings = useLoad(() => api.listBookings(tripId), tripId);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const items = itinerary.data ?? [];
  const destinationList = destinations.data ?? [];
  const events = useMemo(
    () => buildCalendarEvents(bookings.data ?? [], items),
    [bookings.data, itinerary.data],
  );
  const dayIndex = useMemo(() => buildDayIndex(events), [events]);
  const range = useMemo(() => resolveRange({ startDate, endDate }, events), [startDate, endDate, events]);
  const groups = groupItinerary(
    items,
    destinationList.map((destination) => destination.id),
  );

  async function remove(item: ItineraryItemView) {
    if (!window.confirm(`Remove “${item.title}” from the plan?`)) return;
    setBusyId(item.id);
    setError(null);
    try {
      await api.deleteItineraryItem(tripId, item.id);
      itinerary.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-[-0.025em] text-ink">Calendar</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Bookings, accommodation and shared or private plans by day.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            className="px-3"
            onClick={() => navigate(`/trips/${tripId}/destinations`)}
            aria-label="Manage stops on the map"
          >
            <MapPinned size={15} strokeWidth={1.75} aria-hidden="true" />
            Stops
          </Button>
          <Button className="px-3.5" onClick={() => setSheet({ mode: 'create' })}>
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            Add item
          </Button>
        </div>
      </div>

      {destinations.error && <ErrorText>{destinations.error}</ErrorText>}
      {itinerary.error && <ErrorText>{itinerary.error}</ErrorText>}
      {bookings.error && <ErrorText>{bookings.error}</ErrorText>}
      {error && <ErrorText>{error}</ErrorText>}

      {itinerary.loading && !itinerary.data && <p className="text-sm text-ink-muted">Loading plan…</p>}

      <ItineraryCalendar
        tripId={tripId}
        range={range}
        events={events}
        index={dayIndex}
        hasTripDates={Boolean(startDate || endDate)}
        onAddToDay={() => setSheet({ mode: 'create' })}
      />
      {!itinerary.loading && items.length === 0 && (
        <p className="text-sm leading-relaxed text-ink-muted">
          Nothing planned yet. Agree an idea or add a plan item with a day and time.
        </p>
      )}

      <div className="flex flex-col gap-6">
        {groups.map((group) => {
          const destination = destinationList.find((candidate) => candidate.id === group.destinationId);
          const heading = destination ? placeOptionLabel(destination.place) : 'Other plans';
          return (
            <section key={group.destinationId ?? 'none'} className="flex flex-col gap-4">
              <h3 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">{heading}</h3>
              {group.days.map((day) => (
                <div key={day.dayDate ?? 'unscheduled'} className="flex flex-col gap-2">
                  <h4 className="text-sm font-medium">{formatDayHeading(day.dayDate)}</h4>
                  <ul className="flex flex-col gap-2">
                    {day.items.map((item) => (
                      <ItineraryCard
                        key={item.id}
                        item={item}
                        busy={busyId === item.id}
                        onEdit={() => setSheet({ mode: 'edit', item })}
                        onDelete={() => void remove(item)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          );
        })}
      </div>

      {sheet && (
        <ItineraryItemSheet
          tripId={tripId}
          role={role}
          destinations={destinationList}
          item={sheet.mode === 'edit' ? sheet.item : undefined}
          onClose={() => setSheet(null)}
          onSaved={itinerary.reload}
        />
      )}
    </div>
  );
}

function ItineraryCard({
  item,
  busy,
  onEdit,
  onDelete,
}: {
  item: ItineraryItemView;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const time = formatTimeRange(item.startTime, item.endTime);
  const place = item.place ? placeLabel(item.place) : null;

  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-border">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{item.title}</p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
            item.visibility === 'private'
              ? 'bg-violet-50 text-violet-800 ring-violet-200'
              : 'bg-surface-muted text-primary ring-primary/30'
          }`}
        >
          {item.visibility === 'private' ? 'Private' : 'Shared'}
        </span>
      </div>

      <p className="text-xs text-ink-muted">
        {ITINERARY_KIND_LABEL[item.kind]}
        {time ? ` · ${time}` : ''}
        {time && item.tz ? ` ${item.tz}` : ''}
      </p>

      {place && (
        <p className="text-sm">
          {place.primary}
          {place.secondary && <span className="block text-xs text-ink-muted">{place.secondary}</span>}
        </p>
      )}

      {item.notes && <p className="whitespace-pre-wrap text-sm text-ink/85">{item.notes}</p>}

      <AddedBy name={item.addedByName} />

      <div className="flex flex-wrap items-center gap-3">
        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-primary"
          >
            Open link
          </a>
        )}
        {item.canEdit && (
          <span className="ml-auto flex gap-1">
            <Button variant="ghost" className="min-h-9 px-3" disabled={busy} onClick={onEdit}>
              Edit
            </Button>
            <Button variant="danger" className="min-h-9 px-3" disabled={busy} onClick={onDelete}>
              Remove
            </Button>
          </span>
        )}
      </div>
    </li>
  );
}
