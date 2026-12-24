import { useEffect, useState, type FormEvent } from 'react';
import {
  placeOptionLabel,
  type BookingType,
  type BookingView,
  type BookingVisibility,
  type DestinationView,
  type ItineraryItemView,
  type PlaceView,
  type Role,
} from '@plan-d/shared';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { Button, ErrorText, Field, Select, Sheet, TextArea } from '../../../components/ui';
import { PlacePicker } from '../PlacePicker';
import { BOOKING_TYPE_LABEL } from '../../../lib/itinerary';
import { currencyDigits, defaultCurrencyFor, toMinorUnits } from '../../../lib/currency';
import type { ConfirmationDetails } from '../../../lib/flightConfirmation';
import { useLoad } from '../../../lib/useLoad';
import { FlightFields } from './FlightFields';
import { BookingConfirmationInput, type FileChange } from './BookingConfirmationInput';
import { FlightPasteBox } from './FlightPasteBox';
import { VisibilityPicker } from './VisibilityPicker';

const BOOKING_TYPES: BookingType[] = ['flight', 'train', 'bus', 'stay', 'activity', 'restaurant', 'other'];

const TITLE_PLACEHOLDER: Partial<Record<BookingType, string>> = {
  flight: "e.g. John's flights",
  train: 'e.g. Morning express train',
  bus: 'e.g. Airport shuttle bus',
  stay: 'e.g. City centre hotel',
  activity: 'e.g. Go-karting',
  restaurant: 'e.g. Friday group dinner',
};
const FALLBACK_TITLE_PLACEHOLDER = 'e.g. Travel insurance';

/** Flights default to shared with everyone. Other bookings start private until the creator shares them. */
function defaultVisibilityFor(type: BookingType): BookingVisibility {
  return type === 'flight' ? 'shared_all' : 'private';
}

function majorInputValue(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  const value = minor / 10 ** digits;
  return String(Number(value.toFixed(digits)));
}

interface BookingSheetProps {
  tripId: string;
  role: Role;
  homeCurrency: string;
  destinations: DestinationView[];
  itineraryItems: ItineraryItemView[];
  booking?: BookingView;
  onClose: () => void;
  onSaved: () => void;
}

export function BookingSheet({
  tripId,
  homeCurrency,
  destinations,
  itineraryItems,
  booking,
  onClose,
  onSaved,
}: BookingSheetProps) {
  const members = useLoad(() => api.listMembers(tripId), tripId);
  const [bookingType, setBookingType] = useState<BookingType>(booking?.bookingType ?? 'stay');
  const [visibility, setVisibility] = useState<BookingVisibility>(
    booking?.visibility ?? defaultVisibilityFor(booking?.bookingType ?? 'stay'),
  );
  const [sharedMemberIds, setSharedMemberIds] = useState<string[]>(booking?.sharedMemberIds ?? []);
  const [title, setTitle] = useState(booking?.title ?? '');
  const [provider, setProvider] = useState(booking?.provider ?? '');
  const [reference, setReference] = useState(booking?.reference ?? '');
  const [flightNumber, setFlightNumber] = useState(booking?.flightNumber ?? '');
  const [arrivalPlace, setArrivalPlace] = useState<PlaceView | null>(booking?.arrivalPlace ?? null);
  const isFlight = bookingType === 'flight';
  const typeOptions = BOOKING_TYPES.includes(bookingType) ? BOOKING_TYPES : [...BOOKING_TYPES, bookingType];
  const [itineraryItemId, setItineraryItemId] = useState(booking?.itineraryItemId ?? '');
  const suggestionId = booking?.suggestionId ?? '';
  const [destinationId, setDestinationId] = useState(booking?.destinationId ?? '');
  const [place, setPlace] = useState<PlaceView | null>(booking?.place ?? null);
  const [startsAt, setStartsAt] = useState(booking?.startsAt ?? '');
  const [endsAt, setEndsAt] = useState(booking?.endsAt ?? '');
  const [tz, setTz] = useState(booking?.tz ?? '');
  const [price, setPrice] = useState(
    booking?.price ? majorInputValue(booking.price.minor, booking.price.currency) : '',
  );
  const [currency, setCurrency] = useState(() => {
    if (booking?.price) return booking.price.currency;
    const destination = destinations.find((item) => item.id === booking?.destinationId);
    return defaultCurrencyFor(destination?.place.countryCode, homeCurrency);
  });
  const [currencyTouched, setCurrencyTouched] = useState(false);
  const [confirmationUrl, setConfirmationUrl] = useState(booking?.confirmationUrl ?? '');
  const [documentUrl, setDocumentUrl] = useState(booking?.documentUrl ?? '');
  const [notes, setNotes] = useState(booking?.notes ?? '');
  const [confirmationText, setConfirmationText] = useState(booking?.confirmationText ?? '');
  const [savedFileName, setSavedFileName] = useState<string | null>(booking?.attachmentName ?? null);
  const [fileChange, setFileChange] = useState<FileChange>({ kind: 'keep' });
  /** Set once a new booking is created, so a failed file upload retries as an update, not a duplicate. */
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currencyTouched || booking?.price) return;
    const destination = destinations.find((item) => item.id === destinationId);
    setCurrency(defaultCurrencyFor(destination?.place.countryCode, homeCurrency));
  }, [destinationId, destinations, homeCurrency, currencyTouched, booking?.price]);

  const itineraryChoices = itineraryItems.filter((item) =>
    visibility === 'private' ? true : item.visibility === 'shared',
  );

  function changeBookingType(next: BookingType) {
    setBookingType(next);
    if (!booking) setVisibility(defaultVisibilityFor(next));
  }

  function applyConfirmation(details: ConfirmationDetails) {
    if (details.reference && !reference.trim()) setReference(details.reference);
    if (details.flightNumber && !flightNumber.trim()) setFlightNumber(details.flightNumber);
    if (details.airlineName && !provider.trim()) setProvider(details.airlineName);
    if (details.departsAt && !startsAt) setStartsAt(details.departsAt);
    if (details.arrivesAt && !endsAt) setEndsAt(details.arrivesAt);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const normalizedStart = startsAt.trim().slice(0, 16) || null;
    const normalizedEnd = endsAt.trim().slice(0, 16) || null;
    if (normalizedStart && normalizedEnd && normalizedEnd < normalizedStart) {
      setError('The end time must be after the start time');
      return;
    }

    let priceValue: { minor: number; currency: string } | null = null;
    if (price.trim()) {
      const amount = Number(price);
      const code = currency.trim().toUpperCase();
      if (!Number.isFinite(amount) || amount < 0 || !/^[A-Z]{3}$/.test(code)) {
        setError('Enter a price and a 3-letter currency code, such as JPY or AUD');
        return;
      }
      priceValue = { minor: toMinorUnits(amount, code), currency: code };
    }

    if (visibility === 'shared_selected' && sharedMemberIds.length === 0) {
      setError('Choose at least one member to share with');
      return;
    }

    const sharing = {
      visibility,
      sharedMemberIds: visibility === 'shared_selected' ? sharedMemberIds : null,
    };

    const body = {
      bookingType,
      title: title.trim() || null,
      provider: provider.trim() || null,
      reference: reference.trim() || null,
      flightNumber: isFlight ? flightNumber.trim() || null : null,
      arrivalPlaceId: isFlight ? (arrivalPlace?.id ?? null) : null,
      itineraryItemId: itineraryItemId || null,
      suggestionId: suggestionId || null,
      destinationId: destinationId || null,
      // On create, leave placeId out when empty so the server inherits the destination or idea place.
      placeId: place ? place.id : booking ? null : undefined,
      startsAt: normalizedStart,
      endsAt: normalizedEnd,
      tz: tz.trim() || null,
      price: priceValue,
      confirmationUrl: confirmationUrl.trim() || null,
      documentUrl: documentUrl.trim() || null,
      notes: notes.trim() || null,
      confirmationText: confirmationText.trim() || null,
    };

    setBusy(true);
    let bookingWritten = false;
    try {
      let id = booking?.id ?? savedId;
      if (id) await api.updateBooking(tripId, id, booking && !booking.canEditVisibility ? body : { ...body, ...sharing });
      else id = (await api.createBooking(tripId, { ...body, ...sharing })).id;
      setSavedId(id);
      bookingWritten = true;
      await applyFileChange(id);
      onSaved();
      onClose();
    } catch (err) {
      if (bookingWritten) onSaved();
      setError(bookingWritten ? `Saved the booking, but the file was not updated. ${messageOf(err)}` : messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  async function applyFileChange(bookingId: string) {
    if (fileChange.kind === 'replace') {
      const saved = await api.uploadBookingAttachment(tripId, bookingId, fileChange.file);
      setSavedFileName(saved.attachmentName);
    } else if (fileChange.kind === 'remove') {
      await api.deleteBookingAttachment(tripId, bookingId);
      setSavedFileName(null);
    }
    setFileChange({ kind: 'keep' });
  }

  const titleInput = (
    <Field
      label="Title (optional)"
      placeholder={TITLE_PLACEHOLDER[bookingType] ?? FALLBACK_TITLE_PLACEHOLDER}
      value={title}
      maxLength={120}
      onChange={(event) => setTitle(event.target.value)}
    />
  );

  const providerInput = (
    <Field label="Provider (optional)" value={provider} maxLength={120} onChange={(event) => setProvider(event.target.value)} />
  );

  const dateFields = (
    <>
      <Field
        label={isFlight ? 'Departs (optional)' : 'Starts (optional)'}
        type="datetime-local"
        className="min-w-0 max-w-full"
        value={startsAt}
        onChange={(event) => setStartsAt(event.target.value)}
      />
      <Field
        label={isFlight ? 'Arrives (optional)' : 'Ends (optional)'}
        type="datetime-local"
        className="min-w-0 max-w-full"
        value={endsAt}
        onChange={(event) => setEndsAt(event.target.value)}
      />
      <Field
        label="Time zone (optional)"
        placeholder="e.g. Asia/Tokyo"
        className="min-w-0 max-w-full"
        value={tz}
        maxLength={64}
        onChange={(event) => setTz(event.target.value)}
      />
    </>
  );

  const priceFields = (
    <>
      <div className="grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)_minmax(0,6rem)] gap-3">
        <Field
          label="Price (optional)"
          inputMode="decimal"
          placeholder="0"
          className="min-w-0 max-w-full"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <Field
          label="Currency"
          maxLength={3}
          className="min-w-0 max-w-full"
          value={currency}
          onChange={(event) => {
            setCurrencyTouched(true);
            setCurrency(event.target.value.toUpperCase());
          }}
        />
      </div>
      <p className="-mt-2 text-xs text-muted">Defaults to the destination’s currency, or your home currency.</p>
    </>
  );

  return (
    <Sheet title={booking ? 'Edit booking' : 'Add booking'} onClose={onClose}>
      <form className="flex max-h-[75dvh] max-w-full flex-col gap-4 overflow-y-auto overflow-x-hidden pr-1" onSubmit={submit}>
        <p className="text-xs leading-relaxed text-muted">
          Bookings hold confirmed arrangements. Adding one does not change any idea’s status or add it to the itinerary.
        </p>

        {booking && !booking.canEditVisibility ? (
          <p className="text-sm text-muted">
            {booking.visibility === 'private' ? 'Private to its creator' : 'Shared with the trip'}. Only the creator can change who sees it.
          </p>
        ) : (
          <VisibilityPicker
            bookingType={bookingType}
            value={visibility}
            onChange={setVisibility}
            members={members.data ?? []}
            selectedIds={sharedMemberIds}
            onSelectedIdsChange={setSharedMemberIds}
          />
        )}

        <Select
          label="Booking type"
          value={bookingType}
          onChange={(event) => changeBookingType(event.target.value as BookingType)}
        >
          {typeOptions.map((value) => (
            <option key={value} value={value}>
              {BOOKING_TYPE_LABEL[value]}
            </option>
          ))}
        </Select>

        {isFlight ? (
          <>
            {titleInput}
            <FlightPasteBox onFill={applyConfirmation} />
            <Field
              label="Booking reference (PNR)"
              placeholder="e.g. ABC123"
              value={reference}
              maxLength={6}
              className="font-mono uppercase"
              onChange={(event) => setReference(event.target.value.toUpperCase())}
            />
            <FlightFields
              flightNumber={flightNumber}
              onFlightNumberChange={setFlightNumber}
              departure={place}
              onDepartureChange={setPlace}
              arrival={arrivalPlace}
              onArrivalChange={setArrivalPlace}
            />
            {dateFields}
            {priceFields}
            {providerInput}
          </>
        ) : (
          <>
            {titleInput}
            {providerInput}
            <Field
              label="Confirmation code (optional)"
              value={reference}
              maxLength={120}
              onChange={(event) => setReference(event.target.value)}
            />

            <Select
              label="Linked plan item (optional)"
              value={itineraryItemId}
              onChange={(event) => setItineraryItemId(event.target.value)}
            >
              <option value="">No linked plan item</option>
              {itineraryChoices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                  {item.visibility === 'private' ? ' (Private)' : ''}
                </option>
              ))}
            </Select>

            <Select label="Destination (optional)" value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>
              <option value="">No destination</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {placeOptionLabel(destination.place)}
                </option>
              ))}
            </Select>

            <div className="min-w-0 max-w-full rounded-xl bg-canvas p-3">
              <PlacePicker label="Location (optional)" value={place} onChange={setPlace} />
              {!place && !booking && (
                <p className="mt-2 text-xs text-muted">
                  Left empty, the location comes from the linked destination or idea. It appears on the map.
                </p>
              )}
            </div>
            {dateFields}
            {priceFields}
          </>
        )}

        <Field
          label="Confirmation link (optional)"
          type="url"
          placeholder="https://"
          value={confirmationUrl}
          onChange={(event) => setConfirmationUrl(event.target.value)}
        />
        <Field
          label="Document link (optional)"
          type="url"
          placeholder="https://"
          value={documentUrl}
          onChange={(event) => setDocumentUrl(event.target.value)}
        />

        <BookingConfirmationInput
          text={confirmationText}
          onTextChange={setConfirmationText}
          savedFileName={savedFileName}
          fileChange={fileChange}
          onFileChange={setFileChange}
        />

        <TextArea label="Notes (optional)" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} />

        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : booking ? 'Save changes' : 'Save booking'}
        </Button>
      </form>
    </Sheet>
  );
}
