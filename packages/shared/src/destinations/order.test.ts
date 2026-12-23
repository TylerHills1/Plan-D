import { describe, expect, it } from 'vitest';
import { orderDestinations, usesDateOrder } from './order';

const d = (id: string, sortOrder: number, arriveOn: string | null = null) => ({ id, sortOrder, arriveOn });

describe('orderDestinations', () => {
  it('keeps manual order when no destination has an arrival date', () => {
    const items = [d('b', 1), d('a', 0), d('c', 2)];
    expect(orderDestinations(items).map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('sorts dated destinations by arrival date, ignoring manual order', () => {
    const items = [d('tokyo', 0, '2027-03-10'), d('kyoto', 1, '2027-03-05'), d('osaka', 2, '2027-03-14')];
    expect(orderDestinations(items).map((item) => item.id)).toEqual(['kyoto', 'tokyo', 'osaka']);
  });

  it('places undated destinations after dated ones, in manual order', () => {
    const items = [d('later', 2), d('dated', 0, '2027-03-01'), d('earlier', 1)];
    expect(orderDestinations(items).map((item) => item.id)).toEqual(['dated', 'earlier', 'later']);
  });

  it('uses manual order to break ties on the same arrival date', () => {
    const items = [d('second', 1, '2027-03-01'), d('first', 0, '2027-03-01')];
    expect(orderDestinations(items).map((item) => item.id)).toEqual(['first', 'second']);
  });

  it('does not mutate the input', () => {
    const items = [d('b', 1, '2027-03-02'), d('a', 0, '2027-03-01')];
    orderDestinations(items);
    expect(items.map((item) => item.id)).toEqual(['b', 'a']);
  });
});

describe('usesDateOrder', () => {
  it('is true once any destination has an arrival date', () => {
    expect(usesDateOrder([d('a', 0), d('b', 1)])).toBe(false);
    expect(usesDateOrder([d('a', 0), d('b', 1, '2027-03-01')])).toBe(true);
  });
});
