import type { BookingVisibility } from '../types';

/**
 * Who gets a push when a member adds a booking. Private bookings never notify.
 * Selected and current-member bookings notify only the members they are shared with.
 * The actor never notifies themselves.
 */
export function bookingPushRecipients(
  booking: { visibility: BookingVisibility; sharedMemberIds: string[] },
  actorId: string,
  activeMemberIds: string[],
): string[] {
  if (booking.visibility === 'private') return [];
  const audience =
    booking.visibility === 'shared_all'
      ? activeMemberIds
      : activeMemberIds.filter((id) => booking.sharedMemberIds.includes(id));
  return audience.filter((id) => id !== actorId);
}

/** Ideas and stops are shared with the whole trip. The actor never notifies themselves. */
export function tripPushRecipients(actorId: string, activeMemberIds: string[]): string[] {
  return activeMemberIds.filter((id) => id !== actorId);
}
