import { describe, expect, it } from 'vitest';
import { addDestination, call, makePlace, makeSuggestion, setupTrip, type TripFixture } from './helpers';

interface BookingFixture {
  trip: TripFixture;
  destinationId: string;
  placeId: string;
}

async function setup(): Promise<BookingFixture> {
  const trip = await setupTrip();
  const place = await makePlace(trip.owner.token, {
    name: 'Tokyo',
    localName: '東京都',
    countryCode: 'JP',
    providerRef: 'relation:1543125',
  });
  const destinationId = await addDestination(trip.owner.token, trip.tripId, place.id);
  return { trip, destinationId, placeId: place.id };
}

function createBooking(token: string, tripId: string, body: Record<string, unknown>) {
  return call(`/api/v1/trips/${tripId}/bookings`, {
    method: 'POST',
    token,
    body: { bookingType: 'stay', ...body },
  });
}

function createItineraryItem(token: string, tripId: string, body: Record<string, unknown>) {
  return call(`/api/v1/trips/${tripId}/itinerary`, {
    method: 'POST',
    token,
    body: { kind: 'stay', title: 'Ryokan', ...body },
  });
}

describe('booking permissions and vault fields', () => {
  it('lets any member create shared bookings, recording the creator as owner', async () => {
    const { trip, destinationId } = await setup();

    const memberShared = await createBooking(trip.member.token, trip.tripId, { visibility: 'shared_all' });
    expect(memberShared.status).toBe(201);
    expect(memberShared.json.ownerId).toBe(trip.member.userId);

    const shared = await createBooking(trip.admin.token, trip.tripId, {
      visibility: 'shared_all',
      provider: 'Ryokan Tokyo',
      reference: 'CONF-1234',
      destinationId,
      startsAt: '2027-03-10T15:00',
      tz: 'Asia/Tokyo',
      price: { minor: 4500000, currency: 'JPY' },
    });
    expect(shared.status).toBe(201);
    expect(shared.json).toMatchObject({
      visibility: 'shared_all',
      ownerId: trip.admin.userId,
      provider: 'Ryokan Tokyo',
      reference: 'CONF-1234',
      destinationId,
      startsAt: '2027-03-10T15:00',
      tz: 'Asia/Tokyo',
      price: { minor: 4500000, currency: 'JPY' },
    });

    const privateBooking = await createBooking(trip.member.token, trip.tripId, {
      visibility: 'private',
      bookingType: 'flight',
      provider: 'Airline',
      reference: 'PNR-999',
    });
    expect(privateBooking.status).toBe(201);
    expect(privateBooking.json.visibility).toBe('private');
    expect(privateBooking.json.ownerId).toBe(trip.member.userId);
  });

  it('lets members link private bookings to shared itinerary items, but blocks shared bookings from private items', async () => {
    const { trip } = await setup();
    const sharedItem = await createItineraryItem(trip.owner.token, trip.tripId, { visibility: 'shared' });
    const ownerPrivateItem = await createItineraryItem(trip.owner.token, trip.tripId, { visibility: 'private' });
    const memberPrivateItem = await createItineraryItem(trip.member.token, trip.tripId, { visibility: 'private' });

    const privateOnShared = await createBooking(trip.member.token, trip.tripId, {
      visibility: 'private',
      itineraryItemId: sharedItem.json.id,
    });
    expect(privateOnShared.status).toBe(201);
    expect(privateOnShared.json.itineraryItemId).toBe(sharedItem.json.id);

    const sharedOnOwnPrivate = await createBooking(trip.owner.token, trip.tripId, {
      visibility: 'shared_all',
      itineraryItemId: ownerPrivateItem.json.id,
    });
    expect(sharedOnOwnPrivate.status).toBe(400);
    expect(sharedOnOwnPrivate.json.error.code).toBe('shared_booking_private_item');

    const sharedOnOtherPrivate = await createBooking(trip.owner.token, trip.tripId, {
      visibility: 'shared_all',
      itineraryItemId: memberPrivateItem.json.id,
    });
    expect(sharedOnOtherPrivate.status).toBe(404);

    const privateOnOtherPrivate = await createBooking(trip.admin.token, trip.tripId, {
      visibility: 'private',
      itineraryItemId: memberPrivateItem.json.id,
    });
    expect(privateOnOtherPrivate.status).toBe(404);
  });
});

describe('booking privacy', () => {
  it('filters private bookings in SQL and returns 404 to other members, including owner and admin', async () => {
    const { trip } = await setup();
    const privateBooking = await createBooking(trip.member.token, trip.tripId, {
      visibility: 'private',
      reference: 'SECRET-PNR',
    });
    const sharedBooking = await createBooking(trip.owner.token, trip.tripId, { visibility: 'shared_all' });

    const memberList = await call(`/api/v1/trips/${trip.tripId}/bookings`, { token: trip.member.token });
    expect(memberList.json.bookings.map((b: { id: string }) => b.id).sort()).toEqual(
      [privateBooking.json.id, sharedBooking.json.id].sort(),
    );

    for (const token of [trip.owner.token, trip.admin.token]) {
      const list = await call(`/api/v1/trips/${trip.tripId}/bookings`, { token });
      expect(list.json.bookings.map((b: { id: string }) => b.id)).toEqual([sharedBooking.json.id]);

      const patch = await call(`/api/v1/trips/${trip.tripId}/bookings/${privateBooking.json.id}`, {
        method: 'PATCH',
        token,
        body: { reference: 'Peek' },
      });
      expect(patch.status).toBe(404);

      const remove = await call(`/api/v1/trips/${trip.tripId}/bookings/${privateBooking.json.id}`, {
        method: 'DELETE',
        token,
      });
      expect(remove.status).toBe(404);
    }

    const ownEdit = await call(`/api/v1/trips/${trip.tripId}/bookings/${privateBooking.json.id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { notes: 'Check-in after 3pm' },
    });
    expect(ownEdit.status).toBe(200);
    expect(ownEdit.json.notes).toBe('Check-in after 3pm');
  });
});

describe('booking sharing scopes', () => {
  it('limits shared_selected bookings to the chosen members and lets only the creator change visibility', async () => {
    const { trip } = await setup();
    const booking = await createBooking(trip.member.token, trip.tripId, {
      visibility: 'shared_selected',
      sharedMemberIds: [trip.owner.userId],
    });
    expect(booking.status).toBe(201);
    expect(booking.json).toMatchObject({ sharedMemberIds: [trip.owner.userId], canEditVisibility: true });

    const adminList = await call(`/api/v1/trips/${trip.tripId}/bookings`, { token: trip.admin.token });
    expect(adminList.json.bookings).toEqual([]);

    const ownerList = await call(`/api/v1/trips/${trip.tripId}/bookings`, { token: trip.owner.token });
    expect(ownerList.json.bookings.map((b: { id: string }) => b.id)).toEqual([booking.json.id]);

    const adminChange = await call(`/api/v1/trips/${trip.tripId}/bookings/${booking.json.id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { visibility: 'shared_all' },
    });
    expect(adminChange.status).toBe(403);

    const creatorChange = await call(`/api/v1/trips/${trip.tripId}/bookings/${booking.json.id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { visibility: 'shared_all' },
    });
    expect(creatorChange.status).toBe(200);
    expect(creatorChange.json.visibility).toBe('shared_all');
  });

  it('rejects shared_selected lists that include someone who is not a trip member', async () => {
    const { trip } = await setup();
    const booking = await createBooking(trip.member.token, trip.tripId, {
      visibility: 'shared_selected',
      sharedMemberIds: ['not-a-member'],
    });
    expect(booking.status).toBe(400);
    expect(booking.json.error.code).toBe('unknown_member');
  });
});

describe('bookings and suggestion decisions', () => {
  it('allows bookings only from agreed ideas and never changes the suggestion status', async () => {
    const { trip, destinationId, placeId } = await setup();
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId, { destinationId, placeId });

    const tooEarly = await createBooking(trip.owner.token, trip.tripId, {
      visibility: 'shared_all',
      suggestionId: suggestion.id,
    });
    expect(tooEarly.status).toBe(409);
    expect(tooEarly.json.error.code).toBe('suggestion_not_agreed');

    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/vote`, {
      method: 'PUT',
      token: trip.owner.token,
      body: { vote: 'approve' },
    });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/vote`, {
      method: 'PUT',
      token: trip.admin.token,
      body: { vote: 'approve' },
    });

    const booking = await createBooking(trip.admin.token, trip.tripId, {
      visibility: 'shared_all',
      bookingType: 'activity',
      suggestionId: suggestion.id,
      reference: 'ACT-4433',
    });
    expect(booking.status).toBe(201);
    expect(booking.json.suggestionId).toBe(suggestion.id);

    const after = await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}`, {
      token: trip.owner.token,
    });
    expect(after.json.status).toBe('approved');
  });

  it('lets a pre-agreed idea be booked without changing its status', async () => {
    const { trip } = await setup();
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId);
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
      body: {},
    });

    const booking = await createBooking(trip.admin.token, trip.tripId, {
      visibility: 'shared_all',
      bookingType: 'activity',
      suggestionId: suggestion.id,
    });
    expect(booking.status).toBe(201);

    const after = await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}`, {
      token: trip.owner.token,
    });
    expect(after.json.status).toBe('pre_agreed');
  });

  it('lets an owner delete a shared booking', async () => {
    const { trip } = await setup();
    const booking = await createBooking(trip.owner.token, trip.tripId, { visibility: 'shared_all' });
    const removed = await call(`/api/v1/trips/${trip.tripId}/bookings/${booking.json.id}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    expect(removed.status).toBe(200);
    expect(removed.json.removed).toBe(true);
  });
});
