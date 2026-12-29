import type { BookingType, BookingVisibility } from '../types';
import type { PlaceView } from './places';

export interface BookingView {
  id: string;
  tripId: string;
  visibility: BookingVisibility;
  /** Member IDs for shared_current and shared_selected bookings. Empty otherwise. */
  sharedMemberIds: string[];
  ownerId: string | null;
  /** True when the viewer created the booking and may change who sees it. */
  canEditVisibility: boolean;
  bookingType: BookingType;
  /** The user's own title, or null. Use `displayTitle` for display. */
  title: string | null;
  /** Clean primary label: title, then provider, then linked idea or plan item, then the type label. */
  displayTitle: string;
  provider: string | null;
  reference: string | null;
  /** Normalised flight code such as QF79, set on flight bookings. */
  flightNumber: string | null;
  itineraryItemId: string | null;
  suggestionId: string | null;
  destinationId: string | null;
  placeId: string | null;
  /** Departure airport on flight bookings. */
  place: PlaceView | null;
  /** Arrival airport on flight bookings. */
  arrivalPlace: PlaceView | null;
  /** Local date-time, YYYY-MM-DDTHH:MM, in `tz`. */
  startsAt: string | null;
  endsAt: string | null;
  tz: string | null;
  price: { minor: number; currency: string } | null;
  confirmationUrl: string | null;
  documentUrl: string | null;
  notes: string | null;
  /** Pasted or extracted confirmation email text, or null. */
  confirmationText: string | null;
  /** Original file name of the attached .pdf or .eml, or null. Fetch the file from the attachment endpoint. */
  attachmentName: string | null;
  attachmentMime: string | null;
  /** Creator's display name. "Former Member" when they left the trip. */
  addedByName: string | null;
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingListResponse {
  bookings: BookingView[];
}
