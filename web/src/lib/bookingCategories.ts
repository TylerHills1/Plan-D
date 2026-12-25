import type { BookingType } from '@plan-d/shared';

export type BookingCategory = 'flights' | 'stays' | 'transport' | 'activities' | 'food' | 'other';

export const CATEGORY_ORDER: BookingCategory[] = ['flights', 'stays', 'transport', 'activities', 'food', 'other'];

export const CATEGORY_LABEL: Record<BookingCategory, string> = {
  flights: 'Flights',
  stays: 'Accommodation',
  transport: 'Transportation',
  activities: 'Activities',
  food: 'Food & Drink',
  other: 'Other',
};

const CATEGORY_BY_TYPE: Record<BookingType, BookingCategory> = {
  flight: 'flights',
  stay: 'stays',
  train: 'transport',
  bus: 'transport',
  transfer: 'transport',
  activity: 'activities',
  restaurant: 'food',
  other: 'other',
};

export interface BookingGroup<T extends { bookingType: BookingType }> {
  category: BookingCategory;
  label: string;
  items: T[];
}

/** Groups items into category folders, in display order. Empty categories are omitted. */
export function groupByCategory<T extends { bookingType: BookingType }>(items: T[]): BookingGroup<T>[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABEL[category],
    items: items.filter((item) => CATEGORY_BY_TYPE[item.bookingType] === category),
  })).filter((group) => group.items.length > 0);
}
