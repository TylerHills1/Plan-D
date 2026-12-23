export interface GroupableItem {
  destinationId: string | null;
  dayDate: string | null;
  startTime: string | null;
}

export interface ItineraryDayGroup<T> {
  /** null = unscheduled: no day has been set yet. */
  dayDate: string | null;
  items: T[];
}

export interface ItineraryDestinationGroup<T> {
  /** null = items that are not linked to a destination. */
  destinationId: string | null;
  days: ItineraryDayGroup<T>[];
}

/**
 * Groups items into destination → day, in the destination order given.
 * Within a day, items without a start time come first, then by start time. Unscheduled items come last.
 * Destinations without items are left out.
 */
export function groupItinerary<T extends GroupableItem>(
  items: T[],
  destinationOrder: string[],
): ItineraryDestinationGroup<T>[] {
  const byDestination = new Map<string | null, T[]>();
  for (const item of items) {
    const key = item.destinationId;
    byDestination.set(key, [...(byDestination.get(key) ?? []), item]);
  }

  const keys: (string | null)[] = [
    ...destinationOrder.filter((id) => byDestination.has(id)),
    ...[...byDestination.keys()].filter((id) => id !== null && !destinationOrder.includes(id)),
    ...(byDestination.has(null) ? [null] : []),
  ];

  return keys.map((destinationId) => ({
    destinationId,
    days: groupDays(byDestination.get(destinationId) ?? []),
  }));
}

function groupDays<T extends GroupableItem>(items: T[]): ItineraryDayGroup<T>[] {
  const byDay = new Map<string | null, T[]>();
  for (const item of items) {
    byDay.set(item.dayDate, [...(byDay.get(item.dayDate) ?? []), item]);
  }

  const dayKeys = [...byDay.keys()].sort((a, b) => {
    if (a === b) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return a < b ? -1 : 1;
  });

  return dayKeys.map((dayDate) => ({
    dayDate,
    items: [...(byDay.get(dayDate) ?? [])].sort((a, b) => {
      if (a.startTime === b.startTime) return 0;
      if (a.startTime === null) return -1;
      if (b.startTime === null) return 1;
      return a.startTime < b.startTime ? -1 : 1;
    }),
  }));
}
