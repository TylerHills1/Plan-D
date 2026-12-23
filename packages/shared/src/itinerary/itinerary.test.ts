import { describe, expect, it } from 'vitest';
import { groupItinerary } from './group';
import { scheduleError } from './schedule';
import { isAgreedSuggestion } from './link';

describe('scheduleError', () => {
  it('accepts unscheduled items and a full day with times', () => {
    expect(scheduleError({})).toBeNull();
    expect(scheduleError({ dayDate: '2027-01-10', startTime: '09:00', endTime: '11:30' })).toBeNull();
    expect(scheduleError({ dayDate: '2027-01-10' })).toBeNull();
  });

  it('needs a day before a start time, and a start before an end', () => {
    expect(scheduleError({ startTime: '09:00' })).toBe('A start time needs a day');
    expect(scheduleError({ dayDate: '2027-01-10', endTime: '11:00' })).toBe('An end time needs a start time');
    expect(scheduleError({ dayDate: '2027-01-10', startTime: '11:00', endTime: '09:00' })).toBe(
      'The end time must be after the start time',
    );
  });
});

describe('groupItinerary', () => {
  const item = (id: string, destinationId: string | null, dayDate: string | null, startTime: string | null) => ({
    id,
    destinationId,
    dayDate,
    startTime,
  });

  it('groups by destination in order, then by day, with unscheduled items last', () => {
    const groups = groupItinerary(
      [
        item('a', 'hakuba', '2027-01-12', '10:00'),
        item('b', 'tokyo', null, null),
        item('c', 'tokyo', '2027-01-10', '14:00'),
        item('d', 'tokyo', '2027-01-10', null),
      ],
      ['tokyo', 'hakuba'],
    );

    expect(groups.map((group) => group.destinationId)).toEqual(['tokyo', 'hakuba']);
    expect(groups[0]?.days.map((day) => day.dayDate)).toEqual(['2027-01-10', null]);
    expect(groups[0]?.days[0]?.items.map((i) => i.id)).toEqual(['d', 'c']);
  });

  it('puts unlinked items last and skips empty destinations', () => {
    const groups = groupItinerary(
      [item('x', null, '2027-01-10', '08:00'), item('y', 'tokyo', '2027-01-10', '08:00')],
      ['tokyo', 'hakuba'],
    );
    expect(groups.map((group) => group.destinationId)).toEqual(['tokyo', null]);
  });
});

describe('isAgreedSuggestion', () => {
  it('is true only for approved and pre_agreed ideas', () => {
    expect(isAgreedSuggestion('approved')).toBe(true);
    expect(isAgreedSuggestion('pre_agreed')).toBe(true);
    expect(isAgreedSuggestion('proposed')).toBe(false);
    expect(isAgreedSuggestion('discussing')).toBe(false);
    expect(isAgreedSuggestion('rejected')).toBe(false);
  });
});
