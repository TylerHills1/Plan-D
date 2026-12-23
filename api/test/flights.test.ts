import { describe, expect, it } from 'vitest';
import { call, setupTrip } from './helpers';

describe('flight status endpoint', () => {
  it('returns scheduled for future flight dates without an external lookup', async () => {
    const { owner } = await setupTrip();
    const res = await call('/api/v1/flights/status?flight=qf%2079&date=2099-01-10', { token: owner.token });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ status: 'scheduled' });
  });

  it('returns scheduled for dates more than 24 hours in the past', async () => {
    const { owner } = await setupTrip();
    const res = await call('/api/v1/flights/status?flight=JL52&date=2001-01-10', { token: owner.token });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ status: 'scheduled' });
  });

  it('rejects unauthenticated requests and invalid flight numbers', async () => {
    const { owner } = await setupTrip();
    const anonymous = await call('/api/v1/flights/status?flight=QF79&date=2099-01-10');
    expect(anonymous.status).toBe(401);

    const invalid = await call('/api/v1/flights/status?flight=NOPE&date=2099-01-10', { token: owner.token });
    expect(invalid.status).toBe(400);
  });
});
