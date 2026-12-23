export interface ScheduleFields {
  dayDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

/**
 * Times need a day, and an end time needs a start time. Returns a message for the first rule broken, or null.
 * Used on create, and on PATCH against the merged values.
 */
export function scheduleError(fields: ScheduleFields): string | null {
  if (fields.startTime && !fields.dayDate) return 'A start time needs a day';
  if (fields.endTime && !fields.startTime) return 'An end time needs a start time';
  if (fields.startTime && fields.endTime && fields.endTime <= fields.startTime) {
    return 'The end time must be after the start time';
  }
  return null;
}
