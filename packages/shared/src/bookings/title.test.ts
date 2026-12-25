import { describe, expect, it } from 'vitest';
import { bookingDisplayTitle } from './title';

const base = { title: null, provider: null, bookingType: 'stay' as const };

describe('bookingDisplayTitle', () => {
  it('prefers the booking title', () => {
    expect(bookingDisplayTitle({ ...base, title: 'Ryokan check-in', provider: 'Sakura Inn' })).toBe('Ryokan check-in');
  });

  it('falls back to the provider, then the linked idea, then the linked plan item', () => {
    expect(bookingDisplayTitle({ ...base, provider: 'Sakura Inn', suggestionTitle: 'Stay in Hakuba' })).toBe('Sakura Inn');
    expect(bookingDisplayTitle({ ...base, suggestionTitle: 'Stay in Hakuba', itineraryTitle: 'Check in' })).toBe(
      'Stay in Hakuba',
    );
    expect(bookingDisplayTitle({ ...base, itineraryTitle: 'Check in' })).toBe('Check in');
  });

  it('falls back to the booking type label when nothing else is set', () => {
    expect(bookingDisplayTitle({ ...base, bookingType: 'flight' })).toBe('Flight');
  });

  it('collapses whitespace and ignores blank values', () => {
    expect(bookingDisplayTitle({ ...base, title: '   ', provider: '  Sakura \n  Inn  ' })).toBe('Sakura Inn');
    expect(bookingDisplayTitle({ ...base, title: '  ' })).toBe('Accommodation');
  });
});
