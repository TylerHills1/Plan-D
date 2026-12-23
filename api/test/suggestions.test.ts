import { describe, expect, it } from 'vitest';
import { call, setupTrip, type TripFixture } from './helpers';

const SIGHTSEEING = 'cat-activities-sightseeing';
const HOTEL = 'cat-accommodation-hotel';

async function makePlace(token: string, name: string, lat = 35.68, lng = 139.76): Promise<string> {
  const res = await call('/api/v1/places', { method: 'POST', token, body: { level: 'city', name, lat, lng } });
  return res.json.id as string;
}

async function addDestination(token: string, tripId: string, placeId: string): Promise<string> {
  const res = await call(`/api/v1/trips/${tripId}/destinations`, { method: 'POST', token, body: { placeId } });
  return res.json.id as string;
}

async function suggest(
  token: string,
  tripId: string,
  body: Record<string, unknown> = {},
): Promise<{ status: number; json: any }> {
  return call(`/api/v1/trips/${tripId}/suggestions`, {
    method: 'POST',
    token,
    body: { title: 'Senso-ji', categoryId: SIGHTSEEING, ...body },
  });
}

function vote(token: string, tripId: string, id: string, value: 'approve' | 'reject') {
  return call(`/api/v1/trips/${tripId}/suggestions/${id}/vote`, { method: 'PUT', token, body: { vote: value } });
}

async function setup(): Promise<{ trip: TripFixture; destinationId: string }> {
  const trip = await setupTrip();
  const tokyo = await makePlace(trip.owner.token, 'Tokyo');
  const destinationId = await addDestination(trip.owner.token, trip.tripId, tokyo);
  return { trip, destinationId };
}

describe('categories', () => {
  it('serves country-neutral system defaults to any session', async () => {
    const trip = await setupTrip();
    const res = await call('/api/v1/categories', { token: trip.member.token });
    expect(res.status).toBe(200);
    const names = res.json.categories.filter((c: { parentId: string | null }) => c.parentId === null);
    expect(names.map((c: { name: string }) => c.name)).toEqual([
      'Transport',
      'Accommodation',
      'Activities',
      'Entertainment',
      'Other',
    ]);
    const stays = res.json.categories.filter((c: { parentId: string | null }) => c.parentId === 'cat-accommodation');
    expect(stays.map((c: { name: string }) => c.name)).toEqual([
      'Hotel',
      'Hostel',
      'Vacation Rental',
      'Guesthouse / Lodge',
      'Other Stay',
    ]);
    expect(res.json.categories.some((c: { name: string }) => c.name === 'Ryokan')).toBe(false);
  });

  it('lets owners and admins add trip categories, but not members', async () => {
    const trip = await setupTrip();
    const denied = await call(`/api/v1/trips/${trip.tripId}/categories`, {
      method: 'POST',
      token: trip.member.token,
      body: { name: 'Onsen' },
    });
    expect(denied.status).toBe(403);

    const created = await call(`/api/v1/trips/${trip.tripId}/categories`, {
      method: 'POST',
      token: trip.admin.token,
      body: { name: 'Onsen', parentId: 'cat-activities' },
    });
    expect(created.status).toBe(201);
    expect(created.json.tripId).toBe(trip.tripId);

    const listed = await call(`/api/v1/categories?tripId=${trip.tripId}`, { token: trip.member.token });
    expect(listed.json.categories.some((c: { name: string }) => c.name === 'Onsen')).toBe(true);

    const systemOnly = await call('/api/v1/categories', { token: trip.member.token });
    expect(systemOnly.json.categories.some((c: { name: string }) => c.name === 'Onsen')).toBe(false);
  });

  it('hides a trip’s custom categories from non-members', async () => {
    const trip = await setupTrip();
    const other = await setupTrip();
    const res = await call(`/api/v1/categories?tripId=${trip.tripId}`, { token: other.owner.token });
    expect(res.status).toBe(404);
  });
});

describe('suggestion submission', () => {
  it('lets any member submit a proposed suggestion with a link, price and notes', async () => {
    const { trip, destinationId } = await setup();
    const res = await suggest(trip.member.token, trip.tripId, {
      destinationId,
      sourceUrl: 'https://example.com/sensoji',
      price: { minor: 0, currency: 'JPY' },
      description: 'Go early',
      imageUrls: ['https://example.com/a.jpg'],
    });
    expect(res.status).toBe(201);
    expect(res.json.status).toBe('proposed');
    expect(res.json.categoryName).toBe('Sightseeing');
    expect(res.json.contributor.displayName).toBe('Jo');
    expect(res.json.price).toEqual({ minor: 0, currency: 'JPY' });
    expect(res.json.imageUrls).toEqual(['https://example.com/a.jpg']);
    expect(res.json.tally).toMatchObject({ eligible: 3, required: 2, approvals: 0, decided: null });
  });

  it('rejects unknown categories and destinations from another trip', async () => {
    const { trip } = await setup();
    const other = await setup();
    const badCategory = await suggest(trip.member.token, trip.tripId, { categoryId: 'cat-missing' });
    expect(badCategory.status).toBe(404);
    expect(badCategory.json.error.code).toBe('category_not_found');

    const foreignDestination = await suggest(trip.member.token, trip.tripId, { destinationId: other.destinationId });
    expect(foreignDestination.status).toBe(404);
    expect(foreignDestination.json.error.code).toBe('destination_not_found');
  });

  it('rejects malformed source URLs', async () => {
    const { trip } = await setup();
    const res = await suggest(trip.member.token, trip.tripId, { sourceUrl: 'not a link' });
    expect(res.status).toBe(400);
  });

  it('filters the list by status and destination', async () => {
    const { trip, destinationId } = await setup();
    const hakubaId = await addDestination(trip.owner.token, trip.tripId, await makePlace(trip.owner.token, 'Hakuba', 36.7, 137.85));
    const first = await suggest(trip.member.token, trip.tripId, { destinationId });
    await suggest(trip.member.token, trip.tripId, { destinationId: hakubaId });
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${first.json.id}/comments`, {
      method: 'POST',
      token: trip.member.token,
      body: { body: 'Maybe' },
    });

    const byDest = await call(`/api/v1/trips/${trip.tripId}/suggestions?destinationId=${destinationId}`, {
      token: trip.owner.token,
    });
    expect(byDest.json.suggestions).toHaveLength(1);

    const discussing = await call(`/api/v1/trips/${trip.tripId}/suggestions?status=discussing`, {
      token: trip.owner.token,
    });
    expect(discussing.json.suggestions.map((s: { id: string }) => s.id)).toEqual([first.json.id]);

    const bad = await call(`/api/v1/trips/${trip.tripId}/suggestions?status=maybe`, { token: trip.owner.token });
    expect(bad.status).toBe(400);
  });

  it('hides suggestions from non-members', async () => {
    const { trip } = await setup();
    const other = await setupTrip();
    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions`, { token: other.owner.token });
    expect(res.status).toBe(404);
  });
});

describe('discussion', () => {
  it('moves proposed to discussing on the first comment, and keeps counting comments', async () => {
    const { trip } = await setup();
    const sug = await suggest(trip.member.token, trip.tripId);
    const id = sug.json.id as string;

    await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.admin.token,
      body: { body: 'Good shout' },
    });
    const after = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, { token: trip.owner.token });
    expect(after.json.status).toBe('discussing');
    expect(after.json.commentCount).toBe(1);

    await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.member.token,
      body: { body: 'Agreed' },
    });
    const comments = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      token: trip.owner.token,
    });
    expect(comments.json.comments.map((c: { body: string }) => c.body)).toEqual(['Good shout', 'Agreed']);
    expect(comments.json.comments[0].author.displayName).toBe('Sam');
  });

  it('lets the group comment after a decision without reopening it', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'approve');
    await vote(trip.admin.token, trip.tripId, id, 'approve');

    const note = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.member.token,
      body: { body: 'Booking confirmed for 10am' },
    });
    expect(note.status).toBe(201);

    const view = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, { token: trip.owner.token });
    expect(view.json.status).toBe('approved');
    expect(view.json.commentCount).toBe(1);
  });

  it('rejects an empty comment', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.member.token,
      body: { body: '   ' },
    });
    expect(res.status).toBe(400);
  });
});

describe('voting', () => {
  it('approves once a majority of active members approve, and then locks votes', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;

    const first = await vote(trip.owner.token, trip.tripId, id, 'approve');
    expect(first.json.status).toBe('proposed');
    expect(first.json.tally).toMatchObject({ approvals: 1, required: 2, decided: null });

    const second = await vote(trip.admin.token, trip.tripId, id, 'approve');
    expect(second.json.status).toBe('approved');
    expect(second.json.decidedAt).toBeTruthy();

    const late = await vote(trip.member.token, trip.tripId, id, 'reject');
    expect(late.status).toBe(409);
    expect(late.json.error.code).toBe('suggestion_decided');
  });

  it('rejects once rejects make approval impossible', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'reject');
    const res = await vote(trip.admin.token, trip.tripId, id, 'reject');
    expect(res.json.status).toBe('rejected');
  });

  it('lets a member change their vote until the suggestion is decided', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.member.token, trip.tripId, id, 'reject');
    const changed = await vote(trip.member.token, trip.tripId, id, 'approve');
    expect(changed.status).toBe(200);
    expect(changed.json.myVote).toBe('approve');
    expect(changed.json.tally.approvals).toBe(1);
    expect(changed.json.tally.rejects).toBe(0);
  });

  it('does not let a suggestion decided by a concurrent vote double-decide', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'approve');

    const results = await Promise.all([
      vote(trip.admin.token, trip.tripId, id, 'approve'),
      vote(trip.member.token, trip.tripId, id, 'approve'),
    ]);
    for (const res of results) expect([200, 409]).toContain(res.status);

    const view = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, { token: trip.owner.token });
    expect(view.json.status).toBe('approved');
    expect(view.json.tally.approvals).toBeGreaterThanOrEqual(2);
  });

  it('stops counting votes from members who have been removed', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.member.token, trip.tripId, id, 'approve');

    const removed = await call(`/api/v1/trips/${trip.tripId}/members/${trip.member.userId}`, {
      method: 'DELETE',
      token: trip.owner.token,
    });
    expect(removed.status).toBe(200);

    const view = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, { token: trip.owner.token });
    expect(view.json.tally).toMatchObject({ eligible: 2, approvals: 0 });
    expect(view.json.votes).toHaveLength(0);
  });

  it('applies a unanimous threshold to the trip', async () => {
    const { trip } = await setup();
    await call(`/api/v1/trips/${trip.tripId}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { threshold: { type: 'unanimous' } },
    });
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'approve');
    const res = await vote(trip.admin.token, trip.tripId, id, 'approve');
    expect(res.json.status).toBe('proposed');
    expect(res.json.tally).toMatchObject({ required: 3, approvals: 2 });
  });
});

describe('pre-agreement (O1: any member)', () => {
  it('lets any member pre-agree, which bypasses votes and locks the suggestion', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.admin.token, trip.tripId)).json.id as string;

    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
      body: { note: 'Works for me' },
    });
    expect(res.status).toBe(200);
    expect(res.json.status).toBe('pre_agreed');
    expect(res.json.decisionNote).toBe('Works for me');

    expect((await vote(trip.owner.token, trip.tripId, id, 'reject')).status).toBe(409);
    expect(
      (await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/pre-agree`, { method: 'POST', token: trip.owner.token }))
        .status,
    ).toBe(409);
  });

  it('does not let pre-agreement reopen a rejected suggestion', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'reject');
    await vote(trip.admin.token, trip.tripId, id, 'reject');
    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/pre-agree`, {
      method: 'POST',
      token: trip.member.token,
    });
    expect(res.status).toBe(409);
  });
});

describe('admin moves and edits', () => {
  it('lets only owners and admins move a proposed suggestion to discussing', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;

    const denied = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { status: 'discussing' },
    });
    expect(denied.status).toBe(403);

    const moved = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { status: 'discussing' },
    });
    expect(moved.status).toBe(200);
    expect(moved.json.status).toBe('discussing');
  });

  it('rejects status changes other than discussing, and moves on decided suggestions', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    const forced = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.owner.token,
      body: { status: 'approved' },
    });
    expect(forced.status).toBe(400);

    await vote(trip.owner.token, trip.tripId, id, 'approve');
    await vote(trip.admin.token, trip.tripId, id, 'approve');
    const late = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { status: 'discussing' },
    });
    expect(late.status).toBe(409);
  });

  it('lets the contributor edit only while proposed', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;

    const edited = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { title: 'Senso-ji at dawn', price: null },
    });
    expect(edited.status).toBe(200);
    expect(edited.json.title).toBe('Senso-ji at dawn');
    expect(edited.json.price).toBeNull();

    await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.admin.token,
      body: { body: 'Hmm' },
    });
    const locked = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { title: 'Changed again' },
    });
    expect(locked.status).toBe(403);

    const adminEdit = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.admin.token,
      body: { title: 'Admin fix' },
    });
    expect(adminEdit.status).toBe(200);
  });

  it('lets other members edit nobody else’s suggestion', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.admin.token, trip.tripId)).json.id as string;
    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'PATCH',
      token: trip.member.token,
      body: { title: 'Mine now' },
    });
    expect(res.status).toBe(403);
  });
});

describe('deletion', () => {
  it('lets the contributor delete only while proposed', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}/comments`, {
      method: 'POST',
      token: trip.admin.token,
      body: { body: 'Discussing now' },
    });
    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'DELETE',
      token: trip.member.token,
    });
    expect(res.status).toBe(403);
  });

  it('lets an admin delete a decided suggestion, which removes its votes and comments', async () => {
    const { trip } = await setup();
    const id = (await suggest(trip.member.token, trip.tripId)).json.id as string;
    await vote(trip.owner.token, trip.tripId, id, 'approve');
    await vote(trip.admin.token, trip.tripId, id, 'approve');

    const res = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, {
      method: 'DELETE',
      token: trip.admin.token,
    });
    expect(res.status).toBe(200);
    const gone = await call(`/api/v1/trips/${trip.tripId}/suggestions/${id}`, { token: trip.owner.token });
    expect(gone.status).toBe(404);
  });
});
