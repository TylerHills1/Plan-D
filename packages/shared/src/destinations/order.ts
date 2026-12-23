export interface OrderableDestination {
  sortOrder: number;
  arriveOn: string | null;
}

/**
 * Journey order. Destinations with an arrival date come first, by date. Undated destinations follow in manual order.
 * With no arrival dates, the manual order is unchanged. Returns a new array.
 */
export function orderDestinations<T extends OrderableDestination>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.arriveOn && b.arriveOn && a.arriveOn !== b.arriveOn) return a.arriveOn < b.arriveOn ? -1 : 1;
    if (a.arriveOn && !b.arriveOn) return -1;
    if (!a.arriveOn && b.arriveOn) return 1;
    return a.sortOrder - b.sortOrder;
  });
}

/** Manual reordering is hidden while any destination has an arrival date, because dates set the order. */
export function usesDateOrder<T extends OrderableDestination>(items: T[]): boolean {
  return items.some((item) => item.arriveOn !== null);
}
