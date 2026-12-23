import { describe, expect, it } from 'vitest';
import { addDestination, call, makePlace, makeSuggestion, setupTrip, type TripFixture } from './helpers';

interface ItineraryFixture {
  trip: TripFixture;
  destinationId: string;
  placeId: string;
}

async function setup(): Promise<ItineraryFixture> {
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

function createItem(token: string, tripId: string, body: Record<string, unknown>) {
  return call(`/api/v1/trips/${tripId}/itinerary`, {
    method: 'POST',
    token,
    body: { kind: 'activity', title: 'Walk around Asakusa', ...body },
  });
}

describe('itinerary permissions', () => {
  it('lets owner and admin create shared items, but only allows members private items', async () => {
    const { trip, destinationId } = await setup();

    const memberShared = await createItem(trip.member.token, trip.tripId, { visibility: 'shared' });
    expect(memberShared.status).toBe(403);

    const adminShared = await createItem(trip.admin.token, trip.tripId, {
      visibility: 'shared',
      title: 'Team dinner',
      destinationId,
    });
    expect(adminShared.status).toBe(201);
    expect(adminShared.json.visibility).toBe('shared');
    expect(adminShared.json.ownerId).toBeNull();

    const memberPrivate = await createItem(trip.member.token, trip.tripId, {
      visibility: 'private',
      title: 'Early run',
    });
    expect(memberPrivate.status).toBe(201);
    expect(memberPrivate.json.visibility).toBe('private');
    expect(memberPrivate.json.ownerId).toBe(trip.member.userId);
  });

  it('lets admins edit shared items and blocks members from editing them', async () => {
    const { trip } = await setup();
    const shared = await createItem(trip.owner.token, trip.tripId, { visibility: 'shared' });

    const denied = await call(`/api/v1/trips/${trip.tripId}/itinerary/${shared.json.id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { title: 'Hijacked' },
    });
    expect(denied.status).toBe(403);

    const updated = await call(`/api/v1/trips/${trip.tripId}/itinerary/${shared.json.id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { title: 'Updated plan' },
    });
    expect(updated.status).toBe(200);
    expect(updated.json.title).toBe('Updated plan');
    expect(updated.json.canEdit).toBe(true);
  });
});

describe('itinerary privacy', () => {
  it('filters private items in SQL and returns 404 to everyone else, including owner and admin', async () => {
    const { trip } = await setup();
    const privateItem = await createItem(trip.member.token, trip.tripId, {
      visibility: 'private',
      title: 'Secret onsen',
    });
    const sharedItem = await createItem(trip.owner.token, trip.tripId, { visibility: 'shared' });

    const memberList = await call(`/api/v1/trips/${trip.tripId}/itinerary`, { token: trip.member.token });
    expect(memberList.json.items.map((item: { id: string }) => item.id).sort()).toEqual(
      [privateItem.json.id, sharedItem.json.id].sort(),
    );

    for (const token of [trip.owner.token, trip.admin.token]) {
      const list = await call(`/api/v1/trips/${trip.tripId}/itinerary`, { token });
      expect(list.json.items.map((item: { id: string }) => item.id)).toEqual([sharedItem.json.id]);

      const patch = await call(`/api/v1/trips/${trip.tripId}/itinerary/${privateItem.json.id}`, {
        method: 'PATCH',
        token,
        body: { title: 'Peek' },
      });
      expect(patch.status).toBe(404);

      const remove = await call(`/api/v1/trips/${trip.tripId}/itinerary/${privateItem.json.id}`, {
        method: 'DELETE',
        token,
      });
      expect(remove.status).toBe(404);
    }

    const ownEdit = await call(`/api/v1/trips/${trip.tripId}/itinerary/${privateItem.json.id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { notes: 'Morning only' },
    });
    expect(ownEdit.status).toBe(200);
    expect(ownEdit.json.notes).toBe('Morning only');
  });
});

describe('itinerary scheduling', () => {
  it('stores local day `YYYY-MM-DD` and `HH:MM` times, and validates them', async () => {
    const { trip, destinationId } = await setup();
    const created = await createItem(trip.owner.token, trip.tripId, {
      visibility: 'shared',
      destinationId,
      dayDate: '2027-03-10',
      startTime: '09:30',
      endTime: '11:00',
      tz: 'Asia/Tokyo',
    });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({
      dayDate: '2027-03-10',
      startTime: '09:30',
      endTime: '11:00',
      tz: 'Asia/Tokyo',
    });

    const withoutDay = await createItem(trip.owner.token, trip.tripId, { visibility: 'shared', startTime: '09:00' });
    expect(withoutDay.status).toBe(400);

    const wrongOrder = await createItem(trip.owner.token, trip.tripId, {
      visibility: 'shared',
      dayDate: '2027-03-10',
      startTime: '11:00',
      endTime: '09:00',
    });
    expect(wrongOrder.status).toBe(400);

    const clearingDay = await call(`/api/v1/trips/${trip.tripId}/itinerary/${created.json.id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { dayDate: null },
    });
    expect(clearingDay.status).toBe(400);
    expect(clearingDay.json.error.code).toBe('invalid_schedule');
  });

  it('filters the itinerary by destination', async () => {
    const { trip, destinationId } = await setup();
    await createItem(trip.owner.token, trip.tripId, { visibility: 'shared', destinationId, title: 'In Tokyo' });
    await createItem(trip.owner.token, trip.tripId, { visibility: 'shared', title: 'Unlinked' });

    const res = await call(`/api/v1/trips/${trip.tripId}/itinerary?destinationId=${destinationId}`, {
      token: trip.member.token,
    });
    expect(res.json.items.map((item: { title: string }) => item.title)).toEqual(['In Tokyo']);
  });
});

describe('itinerary from suggestions', () => {
  it('converts only approved or pre-agreed ideas and allows one shared item per idea', async () => {
    const { trip, destinationId, placeId } = await setup();
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId, { destinationId, placeId });

    const tooEarly = await createItem(trip.owner.token, trip.tripId, {
      visibility: 'shared',
      suggestionId: suggestion.id,
    });
    expect(tooEarly.status).toBe(409);
    expect(tooEarly.json.error.code).toBe('suggestion_not_agreed');

    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
      body: {},
    });

    const memberShared = await createItem(trip.member.token, trip.tripId, {
      visibility: 'shared',
      suggestionId: suggestion.id,
    });
    expect(memberShared.status).toBe(403);

    const converted = await createItem(trip.owner.token, trip.tripId, {
      visibility: 'shared',
      suggestionId: suggestion.id,
    });
    expect(converted.status).toBe(201);
    expect(converted.json).toMatchObject({
      title: 'Senso-ji',
      destinationId,
      placeId,
      suggestionId: suggestion.id,
      visibility: 'shared',
    });
    expect(converted.json.place.localName).toBe('東京都');

    const duplicate = await createItem(trip.admin.token, trip.tripId, {
      visibility: 'shared',
      suggestionId: suggestion.id,
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.json.error.code).toBe('already_in_shared_plan');

    const privateCopy = await createItem(trip.member.token, trip.tripId, {
      visibility: 'private',
      suggestionId: suggestion.id,
    });
    expect(privateCopy.status).toBe(201);
  });

  it('deletes shared items and reports removal', async () => {
    const { trip } = await setup();
    const item = await createItem(trip.owner.token, trip.tripId, { visibility: 'shared' });
    const removed = await call(`/api/v1/trips/${trip.tripId}/itinerary/${item.json.id}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    expect(removed.status).toBe(200);
    expect(removed.json.removed).toBe(true);

    const gone = await call(`/api/v1/trips/${trip.tripId}/itinerary/${item.json.id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { title: 'Still there?' },
    });
    expect(gone.status).toBe(404);
  });
});
