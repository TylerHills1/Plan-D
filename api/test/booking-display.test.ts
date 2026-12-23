import { describe, expect, it } from 'vitest';
import { addDestination, call, makePlace, makeSuggestion, setupTrip } from './helpers';

async function setup() {
  const trip = await setupTrip();
  const tokyo = await makePlace(trip.owner.token, { name: 'Tokyo', lat: 35.68, lng: 139.76 });
  const destinationId = await addDestination(trip.owner.token, trip.tripId, tokyo.id);
  return { trip, tokyo, destinationId };
}

function createBooking(token: string, tripId: string, body: Record<string, unknown>) {
  return call(`/api/v1/trips/${tripId}/bookings`, {
    method: 'POST',
    token,
    body: { bookingType: 'stay', visibility: 'shared_all', ...body },
  });
}

describe('booking display title', () => {
  it('uses the booking title and collapses stray whitespace', async () => {
    const { trip } = await setup();
    const res = await createBooking(trip.owner.token, trip.tripId, {
      title: '  Ryokan   check-in ',
      provider: 'Sakura Inn',
      reference: 'CONF-7788',
    });
    expect(res.status).toBe(201);
    expect(res.json.title).toBe('Ryokan check-in');
    expect(res.json.displayTitle).toBe('Ryokan check-in');
    expect(res.json.reference).toBe('CONF-7788');
  });

  it('falls back to provider, then the linked idea, then the linked plan item, then the type label', async () => {
    const { trip, destinationId } = await setup();
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId, { destinationId, title: 'Stay in Hakuba' });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
      body: {},
    });
    const item = await call(`/api/v1/trips/${trip.tripId}/itinerary`, {
      method: 'POST',
      token: trip.owner.token,
      body: { visibility: 'shared', kind: 'stay', title: 'Check in at Hakuba' },
    });

    const withProvider = await createBooking(trip.owner.token, trip.tripId, {
      provider: 'Sakura Inn',
      suggestionId: suggestion.id,
      itineraryItemId: item.json.id,
    });
    expect(withProvider.json.displayTitle).toBe('Sakura Inn');

    const withIdea = await createBooking(trip.owner.token, trip.tripId, {
      suggestionId: suggestion.id,
      itineraryItemId: item.json.id,
    });
    expect(withIdea.json.displayTitle).toBe('Stay in Hakuba');

    const withItem = await createBooking(trip.owner.token, trip.tripId, { itineraryItemId: item.json.id });
    expect(withItem.json.displayTitle).toBe('Check in at Hakuba');

    const bare = await createBooking(trip.owner.token, trip.tripId, { bookingType: 'train' });
    expect(bare.json.displayTitle).toBe('Train');
    expect(bare.json.displayTitle).not.toMatch(/^[0-9a-f-]{20,}$/);
  });

  it('clears the title on PATCH so the display title falls back', async () => {
    const { trip } = await setup();
    const created = await createBooking(trip.owner.token, trip.tripId, { title: 'Dinner', provider: 'Ichiran' });
    const patched = await call(`/api/v1/trips/${trip.tripId}/bookings/${created.json.id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { title: null },
    });
    expect(patched.status).toBe(200);
    expect(patched.json.title).toBeNull();
    expect(patched.json.displayTitle).toBe('Ichiran');
  });

  it('rejects a blank title', async () => {
    const { trip } = await setup();
    const res = await createBooking(trip.owner.token, trip.tripId, { title: '   ' });
    expect(res.status).toBe(400);
  });
});

describe('booking place', () => {
  it('inherits the linked destination place when no place is given', async () => {
    const { trip, tokyo, destinationId } = await setup();
    const res = await createBooking(trip.owner.token, trip.tripId, { destinationId });
    expect(res.status).toBe(201);
    expect(res.json.placeId).toBe(tokyo.id);
    expect(res.json.place).toMatchObject({ id: tokyo.id, lat: 35.68, lng: 139.76 });
  });

  it('inherits the linked idea place when there is no destination', async () => {
    const { trip, tokyo } = await setup();
    const suggestion = await makeSuggestion(trip.member.token, trip.tripId, { placeId: tokyo.id });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${suggestion.id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
      body: {},
    });
    const res = await createBooking(trip.owner.token, trip.tripId, { suggestionId: suggestion.id });
    expect(res.json.placeId).toBe(tokyo.id);
  });

  it('keeps an explicit place over the inherited one, and allows clearing it with null', async () => {
    const { trip, destinationId } = await setup();
    const hakuba = await makePlace(trip.owner.token, { name: 'Hakuba', lat: 36.7, lng: 137.85 });

    const explicit = await createBooking(trip.owner.token, trip.tripId, { destinationId, placeId: hakuba.id });
    expect(explicit.json.placeId).toBe(hakuba.id);

    const cleared = await createBooking(trip.owner.token, trip.tripId, { destinationId, placeId: null });
    expect(cleared.json.placeId).toBeNull();
    expect(cleared.json.place).toBeNull();
  });

  it('sets the place on PATCH without inheriting again', async () => {
    const { trip, destinationId } = await setup();
    const created = await createBooking(trip.owner.token, trip.tripId, { destinationId });
    const hakuba = await makePlace(trip.owner.token, { name: 'Hakuba', lat: 36.7, lng: 137.85 });
    const patched = await call(`/api/v1/trips/${trip.tripId}/bookings/${created.json.id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { placeId: hakuba.id },
    });
    expect(patched.json.placeId).toBe(hakuba.id);
  });
});
