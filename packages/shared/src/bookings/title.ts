import type { BookingType } from '../types';

export const BOOKING_TYPE_LABEL: Record<BookingType, string> = {
  flight: 'Flight',
  train: 'Train',
  bus: 'Bus',
  stay: 'Accommodation',
  activity: 'Activity',
  restaurant: 'Restaurant',
  transfer: 'Transfer',
  other: 'Other',
};

export interface BookingTitleInput {
  title: string | null;
  provider: string | null;
  suggestionTitle?: string | null;
  itineraryTitle?: string | null;
  bookingType: BookingType;
}

function clean(value: string | null | undefined): string | null {
  const text = value?.replace(/\s+/g, ' ').trim();
  return text ? text : null;
}

/** Primary label for a booking. Never returns an ID or a reference code. */
export function bookingDisplayTitle(input: BookingTitleInput): string {
  return (
    clean(input.title) ??
    clean(input.provider) ??
    clean(input.suggestionTitle) ??
    clean(input.itineraryTitle) ??
    BOOKING_TYPE_LABEL[input.bookingType]
  );
}
