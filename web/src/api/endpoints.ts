import type {
  AccountView,
  AdminVerifyResponse,
  Bbox,
  BookingListResponse,
  BookingView,
  Category,
  CommentListResponse,
  CommentView,
  CreatedInvite,
  CreateBookingInput,
  CreateItineraryInput,
  CreateSuggestionInput,
  CreateTripResponse,
  DestinationView,
  FlightStatusView,
  GeocodeResult,
  InviteView,
  ItineraryItemView,
  ItineraryListResponse,
  JoinTripResponse,
  MemberView,
  MyTravel,
  PlaceLevel,
  PlaceView,
  PushConfigResponse,
  PushStatusResponse,
  PushSubscribeInput,
  PushTestResponse,
  RatesResponse,
  Role,
  SuggestionListResponse,
  SuggestionStatus,
  SuggestionView,
  Threshold,
  TripDetail,
  TripListItem,
  TripView,
  UpdateBookingInput,
  UpdateItineraryInput,
  UpdateSuggestionInput,
  VoteValue,
} from '@plan-d/shared';
import { request, requestBlob } from './client';

export interface SuggestionFilters {
  status?: SuggestionStatus;
  destinationId?: string;
}

export const api = {
  createTrip: (body: {
    title: string;
    displayName?: string;
    startDate?: string;
    endDate?: string;
    startingPlaceId?: string;
    initialBbox?: Bbox;
    countryCode?: string;
  }) => request<CreateTripResponse>('/trips', { method: 'POST', body }),

  listTrips: () => request<{ trips: TripListItem[] }>('/trips').then((res) => res.trips),

  getTrip: (tripId: string) => request<TripDetail>(`/trips/${tripId}`),

  updateTrip: (
    tripId: string,
    body: {
      initialBbox?: Bbox | null;
      countryCode?: string;
      startingPlaceId?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      threshold?: Threshold;
    },
  ) => request<{ trip: TripView }>(`/trips/${tripId}`, { method: 'PATCH', body }),

  completeTrip: (tripId: string) =>
    request<{ trip: TripView }>(`/trips/${tripId}/complete`, { method: 'POST' }),

  deleteTrip: (tripId: string) =>
    request<{ id: string; removed: boolean }>(`/trips/${tripId}`, { method: 'DELETE' }),

  listMembers: (tripId: string) =>
    request<{ members: MemberView[] }>(`/trips/${tripId}/members`).then((res) => res.members),

  changeRole: (tripId: string, userId: string, role: 'admin' | 'member') =>
    request<{ member: MemberView }>(`/trips/${tripId}/members/${userId}`, { method: 'PATCH', body: { role } }),

  removeMember: (tripId: string, userId: string) =>
    request<{ userId: string; removed: boolean }>(`/trips/${tripId}/members/${userId}`, { method: 'DELETE' }),

  listInvites: (tripId: string) =>
    request<{ invites: InviteView[] }>(`/trips/${tripId}/invites`).then((res) => res.invites),

  createInvite: (tripId: string, role: Role) =>
    request<CreatedInvite>(`/trips/${tripId}/invites`, { method: 'POST', body: { role } }),

  revokeInvite: (tripId: string, inviteId: string) =>
    request<InviteView>(`/trips/${tripId}/invites/${inviteId}`, { method: 'DELETE' }),

  joinTrip: (token: string, displayName?: string) =>
    request<JoinTripResponse>(`/invites/${token}/join`, {
      method: 'POST',
      body: displayName === undefined ? {} : { displayName },
    }),

  getTravel: (tripId: string) => request<MyTravel>(`/trips/${tripId}/me`),

  updateTravel: (tripId: string, body: { departurePlaceId?: string | null; arrivalPlaceId?: string | null }) =>
    request<MyTravel>(`/trips/${tripId}/me`, { method: 'PATCH', body }),

  listDestinations: (tripId: string) =>
    request<{ destinations: DestinationView[] }>(`/trips/${tripId}/destinations`).then((res) => res.destinations),

  createDestination: (tripId: string, placeId: string) =>
    request<DestinationView>(`/trips/${tripId}/destinations`, { method: 'POST', body: { placeId } }),

  deleteDestination: (tripId: string, destinationId: string) =>
    request<{ id: string; removed: boolean }>(`/trips/${tripId}/destinations/${destinationId}`, { method: 'DELETE' }),

  reorderDestinations: (tripId: string, order: string[]) =>
    request<{ destinations: DestinationView[] }>(`/trips/${tripId}/destinations/order`, {
      method: 'PUT',
      body: { order },
    }),

  geocode: (query: string) =>
    request<{ results: GeocodeResult[]; cached: boolean }>(`/geocode?q=${encodeURIComponent(query)}`).then(
      (res) => (Array.isArray(res?.results) ? res.results : []),
    ),

  createPlace: (body: {
    level: PlaceLevel;
    name: string;
    localName?: string;
    countryCode?: string;
    lat: number;
    lng: number;
    bbox?: Bbox;
    providerRef?: string;
  }) => request<PlaceView>('/places', { method: 'POST', body }),

  getAccount: () => request<AccountView>('/me'),

  updateAccount: (body: { homeCurrency: string | null }) =>
    request<AccountView>('/me', { method: 'PATCH', body }),

  getRates: (base: string) => request<RatesResponse>(`/rates?base=${encodeURIComponent(base)}`),

  listCategories: (tripId: string) =>
    request<{ categories: Category[] }>(`/categories?tripId=${encodeURIComponent(tripId)}`).then(
      (res) => res.categories,
    ),

  listSuggestions: (tripId: string, filters: SuggestionFilters) => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.destinationId) params.set('destinationId', filters.destinationId);
    const query = params.toString();
    return request<SuggestionListResponse>(`/trips/${tripId}/suggestions${query ? `?${query}` : ''}`).then(
      (res) => res.suggestions,
    );
  },

  getSuggestion: (tripId: string, suggestionId: string) =>
    request<SuggestionView>(`/trips/${tripId}/suggestions/${suggestionId}`),

  createSuggestion: (tripId: string, body: CreateSuggestionInput) =>
    request<SuggestionView>(`/trips/${tripId}/suggestions`, { method: 'POST', body }),

  updateSuggestion: (tripId: string, suggestionId: string, body: UpdateSuggestionInput) =>
    request<SuggestionView>(`/trips/${tripId}/suggestions/${suggestionId}`, { method: 'PATCH', body }),

  listComments: (tripId: string, suggestionId: string) =>
    request<CommentListResponse>(`/trips/${tripId}/suggestions/${suggestionId}/comments`).then(
      (res) => res.comments,
    ),

  addComment: (tripId: string, suggestionId: string, body: string) =>
    request<CommentView>(`/trips/${tripId}/suggestions/${suggestionId}/comments`, {
      method: 'POST',
      body: { body },
    }),

  castVote: (tripId: string, suggestionId: string, vote: VoteValue) =>
    request<SuggestionView>(`/trips/${tripId}/suggestions/${suggestionId}/vote`, { method: 'PUT', body: { vote } }),

  preAgree: (tripId: string, suggestionId: string) =>
    request<SuggestionView>(`/trips/${tripId}/suggestions/${suggestionId}/pre-agree`, { method: 'POST' }),

  listItinerary: (tripId: string, destinationId?: string) => {
    const query = destinationId ? `?destinationId=${encodeURIComponent(destinationId)}` : '';
    return request<ItineraryListResponse>(`/trips/${tripId}/itinerary${query}`).then((res) => res.items);
  },

  createItineraryItem: (tripId: string, body: CreateItineraryInput) =>
    request<ItineraryItemView>(`/trips/${tripId}/itinerary`, { method: 'POST', body }),

  updateItineraryItem: (tripId: string, id: string, body: UpdateItineraryInput) =>
    request<ItineraryItemView>(`/trips/${tripId}/itinerary/${id}`, { method: 'PATCH', body }),

  deleteItineraryItem: (tripId: string, id: string) =>
    request<{ id: string; removed: boolean }>(`/trips/${tripId}/itinerary/${id}`, { method: 'DELETE' }),

  listBookings: (tripId: string) =>
    request<BookingListResponse>(`/trips/${tripId}/bookings`).then((res) => res.bookings),

  createBooking: (tripId: string, body: CreateBookingInput) =>
    request<BookingView>(`/trips/${tripId}/bookings`, { method: 'POST', body }),

  updateBooking: (tripId: string, id: string, body: UpdateBookingInput) =>
    request<BookingView>(`/trips/${tripId}/bookings/${id}`, { method: 'PATCH', body }),

  deleteBooking: (tripId: string, id: string) =>
    request<{ id: string; removed: boolean }>(`/trips/${tripId}/bookings/${id}`, { method: 'DELETE' }),

  uploadBookingAttachment: (tripId: string, bookingId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<BookingView>(`/trips/${tripId}/bookings/${bookingId}/attachment`, { method: 'POST', body: form });
  },

  downloadBookingAttachment: (tripId: string, bookingId: string) =>
    requestBlob(`/trips/${tripId}/bookings/${bookingId}/attachment`),

  deleteBookingAttachment: (tripId: string, bookingId: string) =>
    request<BookingView>(`/trips/${tripId}/bookings/${bookingId}/attachment`, { method: 'DELETE' }),

  flightStatus: (flight: string, date: string) =>
    request<FlightStatusView>(`/flights/status?flight=${encodeURIComponent(flight)}&date=${date}`),

  getPushConfig: (tripId: string) => request<PushConfigResponse>(`/trips/${tripId}/push/config`),

  getPushStatus: (tripId: string, endpoint: string) =>
    request<PushStatusResponse>(`/trips/${tripId}/push/status?endpoint=${encodeURIComponent(endpoint)}`),

  subscribePush: (tripId: string, body: PushSubscribeInput) =>
    request<PushStatusResponse>(`/trips/${tripId}/push/subscription`, { method: 'POST', body }),

  unsubscribePush: (tripId: string, endpoint: string) =>
    request<PushStatusResponse>(`/trips/${tripId}/push/subscription`, { method: 'DELETE', body: { endpoint } }),

  verifyAdminSecret: (secret: string) =>
    request<AdminVerifyResponse>('/admin/verify', { method: 'POST', headers: { 'X-Admin-Secret': secret } }),

  sendTestPush: (tripId: string) =>
    request<PushTestResponse>(`/trips/${tripId}/push/test`, { method: 'POST' }),
};
