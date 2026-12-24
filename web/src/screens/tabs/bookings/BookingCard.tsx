import { placeLabel, placeOptionLabel, type BookingView, type DestinationView, type ItineraryItemView, type SuggestionView } from '@plan-d/shared';
import { Button } from '../../../components/ui';
import { CopyButton } from '../../../components/CopyButton';
import { Money } from '../../../components/Money';
import { BOOKING_TYPE_LABEL, formatBookingTime } from '../../../lib/itinerary';
import { BookingConfirmation } from './BookingConfirmation';

interface BookingCardProps {
  booking: BookingView;
  homeCurrency: string;
  busy: boolean;
  destination?: DestinationView;
  linkedItem?: ItineraryItemView;
  linkedSuggestion?: SuggestionView;
  onEdit: () => void;
  onDelete: () => void;
}

/** Card for non-flight bookings. */
export function BookingCard({
  booking,
  homeCurrency,
  busy,
  destination,
  linkedItem,
  linkedSuggestion,
  onEdit,
  onDelete,
}: BookingCardProps) {
  const place = booking.place ? placeLabel(booking.place) : null;
  const time = formatBookingTime(booking);

  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-accent uppercase">Booked</p>
          <p className="font-medium break-words">{booking.displayTitle}</p>
          {booking.displayTitle !== BOOKING_TYPE_LABEL[booking.bookingType] && (
            <p className="text-xs text-muted">{BOOKING_TYPE_LABEL[booking.bookingType]}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent ring-1 ring-accent/30">
            {BOOKING_TYPE_LABEL[booking.bookingType]}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
              booking.visibility === 'private'
                ? 'bg-violet-50 text-violet-800 ring-violet-200'
                : 'bg-canvas text-ink ring-line'
            }`}
          >
            {booking.visibility === 'private' ? 'Private' : 'Shared'}
          </span>
        </div>
      </div>

      {booking.reference && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-canvas px-3 py-2">
          <span className="text-xs text-muted">Confirmation code</span>
          <code className="mr-auto font-mono text-sm font-semibold break-all">{booking.reference}</code>
          <CopyButton value={booking.reference} label="Copy code" />
        </div>
      )}

      {time && <p className="text-sm">{time}</p>}

      {(place || destination) && (
        <p className="text-sm">
          {place ? place.primary : destination ? placeOptionLabel(destination.place) : null}
          {place?.secondary && <span className="block text-xs text-muted">{place.secondary}</span>}
        </p>
      )}

      {linkedSuggestion && <p className="text-xs text-muted">From agreed idea: {linkedSuggestion.title}</p>}
      {linkedItem && <p className="text-xs text-muted">Linked plan item: {linkedItem.title}</p>}

      {booking.price && (
        <p className="text-sm font-medium">
          <Money price={booking.price} homeCurrency={homeCurrency} />
        </p>
      )}

      {booking.notes && <p className="whitespace-pre-wrap text-sm text-ink/85">{booking.notes}</p>}

      <BookingConfirmation booking={booking} />

      <div className="flex flex-wrap items-center gap-3">
        {booking.confirmationUrl && (
          <a href={booking.confirmationUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-accent">
            Confirmation link
          </a>
        )}
        {booking.documentUrl && (
          <a href={booking.documentUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-accent">
            Document
          </a>
        )}
        {booking.canEdit && (
          <span className="ml-auto flex gap-1">
            <Button variant="ghost" className="min-h-9 px-3" disabled={busy} onClick={onEdit}>
              Edit
            </Button>
            <Button variant="danger" className="min-h-9 px-3" disabled={busy} onClick={onDelete}>
              Delete
            </Button>
          </span>
        )}
      </div>
    </article>
  );
}
