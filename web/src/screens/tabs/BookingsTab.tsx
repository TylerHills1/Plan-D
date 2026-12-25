import { useState } from 'react';
import type { BookingView, Role } from '@plan-d/shared';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { Button, ErrorText } from '../../components/ui';
import { useLoad } from '../../lib/useLoad';
import { flightInfo } from '../../lib/flights';
import { groupByCategory, type BookingCategory } from '../../lib/bookingCategories';
import { BookingSheet } from './bookings/BookingSheet';
import { BookingCard } from './bookings/BookingCard';
import { BookingFolder } from './bookings/BookingFolder';
import { FlightPassCard } from './bookings/FlightPassCard';

interface BookingsTabProps {
  tripId: string;
  role: Role;
  homeCurrency: string;
}

type SheetState = { mode: 'create' } | { mode: 'edit'; booking: BookingView } | null;

export function BookingsTab({ tripId, role, homeCurrency }: BookingsTabProps) {
  const bookings = useLoad(() => api.listBookings(tripId), tripId);
  const destinations = useLoad(() => api.listDestinations(tripId), tripId);
  const itinerary = useLoad(() => api.listItinerary(tripId), tripId);
  const suggestions = useLoad(() => api.listSuggestions(tripId, {}), tripId);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const destinationList = destinations.data ?? [];
  const itineraryItems = itinerary.data ?? [];
  const suggestionList = suggestions.data ?? [];
  const groups = groupByCategory(bookings.data ?? []);

  async function remove(booking: BookingView) {
    if (!window.confirm('Delete this booking from the vault?')) return;
    setBusyId(booking.id);
    setError(null);
    try {
      await api.deleteBooking(tripId, booking.id);
      bookings.reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusyId(null);
    }
  }

  function renderBooking(booking: BookingView, category: BookingCategory, index: number, previous?: BookingView) {
    const info = booking.bookingType === 'flight' && booking.flightNumber ? flightInfo(booking.flightNumber) : null;
    const onEdit = () => setSheet({ mode: 'edit', booking });
    const onDelete = () => void remove(booking);
    if (info) {
      return (
        <FlightPassCard
          key={booking.id}
          booking={booking}
          category={category}
          info={info}
          homeCurrency={homeCurrency}
          busy={busyId === booking.id}
          stackIndex={index}
          previousId={previous?.id}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      );
    }
    return (
      <BookingCard
        key={booking.id}
        booking={booking}
        category={category}
        homeCurrency={homeCurrency}
        busy={busyId === booking.id}
        destination={destinationList.find((item) => item.id === booking.destinationId)}
        linkedItem={itineraryItems.find((item) => item.id === booking.itineraryItemId)}
        linkedSuggestion={suggestionList.find((item) => item.id === booking.suggestionId)}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Bookings vault</h2>
          <p className="text-xs text-muted">Confirmed arrangements, kept separate from ideas and the plan.</p>
        </div>
        <Button onClick={() => setSheet({ mode: 'create' })}>Add booking</Button>
      </div>

      {bookings.error && <ErrorText>{bookings.error}</ErrorText>}
      {error && <ErrorText>{error}</ErrorText>}

      {bookings.loading && !bookings.data && <p className="text-sm text-muted">Loading bookings…</p>}
      {!bookings.loading && (bookings.data?.length ?? 0) === 0 && (
        <p className="text-sm leading-relaxed text-muted">
          No bookings yet. Save confirmation codes, times and links here when arrangements are booked.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {groups.map((group) => (
          <BookingFolder key={group.category} category={group.category} label={group.label} count={group.items.length}>
            {group.items.map((booking, index) => renderBooking(booking, group.category, index, group.items[index - 1]))}
          </BookingFolder>
        ))}
      </div>

      {sheet && (
        <BookingSheet
          tripId={tripId}
          role={role}
          homeCurrency={homeCurrency}
          destinations={destinationList}
          itineraryItems={itineraryItems}
          booking={sheet.mode === 'edit' ? sheet.booking : undefined}
          onClose={() => setSheet(null)}
          onSaved={bookings.reload}
        />
      )}
    </div>
  );
}
