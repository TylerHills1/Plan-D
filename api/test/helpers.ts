import { SELF } from 'cloudflare:test';

// Responses are untyped JSON in tests. Each assertion checks the fields it uses.
export interface ApiResponse {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
}

export async function call(
  path: string,
  options: { method?: string; token?: string; body?: unknown; ip?: string } = {},
): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.ip) headers['CF-Connecting-IP'] = options.ip;

  const res = await SELF.fetch(`http://localhost${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

export interface Session {
  token: string;
  userId: string;
}

export interface TripFixture {
  tripId: string;
  owner: Session;
  admin: Session;
  member: Session;
  adminInviteId: string;
  memberInviteId: string;
}

async function join(token: string, displayName: string): Promise<Session> {
  const res = await call(`/api/v1/invites/${token}/join`, {
    method: 'POST',
    body: { displayName },
    ip: crypto.randomUUID(),
  });
  if (res.status !== 201) throw new Error(`join failed: ${res.status} ${JSON.stringify(res.json)}`);
  return { token: res.json.session.token, userId: res.json.session.userId };
}

/** Owner creates a trip, then one admin and one member join through invite links. */
export async function setupTrip(): Promise<TripFixture> {
  const created = await call('/api/v1/trips', {
    method: 'POST',
    body: { title: 'Japan', displayName: 'Tyler' },
  });
  if (created.status !== 201) throw new Error(`create failed: ${created.status}`);
  const tripId: string = created.json.trip.id;
  const owner: Session = { token: created.json.session.token, userId: created.json.session.userId };

  const adminInvite = await call(`/api/v1/trips/${tripId}/invites`, {
    method: 'POST',
    token: owner.token,
    body: { role: 'admin' },
  });
  const admin = await join(adminInvite.json.token, 'Sam');

  const memberInvite = await call(`/api/v1/trips/${tripId}/invites`, {
    method: 'POST',
    token: owner.token,
    body: { role: 'member' },
  });
  const member = await join(memberInvite.json.token, 'Jo');

  return {
    tripId,
    owner,
    admin,
    member,
    adminInviteId: adminInvite.json.id,
    memberInviteId: memberInvite.json.id,
  };
}

export async function makePlace(
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<{ id: string; name: string }> {
  const res = await call('/api/v1/places', {
    method: 'POST',
    token,
    body: { level: 'city', name: 'Tokyo', lat: 35.68, lng: 139.76, ...overrides },
  });
  if (res.status !== 201 && res.status !== 200) throw new Error(`place failed: ${res.status}`);
  return res.json;
}

export async function addDestination(token: string, tripId: string, placeId: string): Promise<string> {
  const res = await call(`/api/v1/trips/${tripId}/destinations`, {
    method: 'POST',
    token,
    body: { placeId },
  });
  if (res.status !== 201) throw new Error(`destination failed: ${res.status} ${JSON.stringify(res.json)}`);
  return res.json.id as string;
}

export async function makeSuggestion(
  token: string,
  tripId: string,
  body: Record<string, unknown> = {},
): Promise<{ id: string; status: string }> {
  const res = await call(`/api/v1/trips/${tripId}/suggestions`, {
    method: 'POST',
    token,
    body: {
      title: 'Senso-ji',
      categoryId: 'cat-activities-sightseeing',
      ...body,
    },
  });
  if (res.status !== 201) throw new Error(`suggestion failed: ${res.status} ${JSON.stringify(res.json)}`);
  return res.json;
}
