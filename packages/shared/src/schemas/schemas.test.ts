import { describe, expect, it } from 'vitest';
import { bboxSchema, createSuggestionSchema, createTripSchema, thresholdSchema, updateTripSchema } from '../index';

describe('bboxSchema', () => {
  it('accepts [west, south, east, north]', () => {
    expect(bboxSchema.safeParse([122.9, 24.0, 145.8, 45.6]).success).toBe(true);
  });

  it('rejects inverted bounds', () => {
    expect(bboxSchema.safeParse([145.8, 24.0, 122.9, 45.6]).success).toBe(false);
    expect(bboxSchema.safeParse([122.9, 45.6, 145.8, 24.0]).success).toBe(false);
  });
});

describe('thresholdSchema', () => {
  it('requires a value for fixed thresholds', () => {
    expect(thresholdSchema.safeParse({ type: 'fixed' }).success).toBe(false);
    expect(thresholdSchema.safeParse({ type: 'fixed', value: 5 }).success).toBe(true);
  });
});

describe('createTripSchema', () => {
  it('needs only a title', () => {
    expect(createTripSchema.safeParse({ title: 'Japan' }).success).toBe(true);
    expect(createTripSchema.safeParse({ title: '   ' }).success).toBe(false);
  });

  it('accepts an optional initial bbox', () => {
    expect(createTripSchema.safeParse({ title: 'Japan', initialBbox: [122.9, 24, 145.8, 45.6] }).success).toBe(true);
  });
});

describe('updateTripSchema', () => {
  it('rejects an empty update', () => {
    expect(updateTripSchema.safeParse({}).success).toBe(false);
  });

  it('allows clearing dates and the initial bbox', () => {
    expect(updateTripSchema.safeParse({ startDate: null, initialBbox: null }).success).toBe(true);
  });
});

describe('createSuggestionSchema', () => {
  it('validates links, price and currency', () => {
    const base = { title: 'Hotel', categoryId: 'cat-1' };
    expect(createSuggestionSchema.safeParse({ ...base, sourceUrl: 'https://example.com' }).success).toBe(true);
    expect(createSuggestionSchema.safeParse({ ...base, sourceUrl: 'not a url' }).success).toBe(false);
    expect(createSuggestionSchema.safeParse({ ...base, price: { minor: 1200, currency: 'JPY' } }).success).toBe(true);
    expect(createSuggestionSchema.safeParse({ ...base, price: { minor: 1200, currency: 'yen' } }).success).toBe(false);
  });
});
