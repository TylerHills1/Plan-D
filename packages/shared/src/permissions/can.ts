import { isOpenStatus } from '../approval/status';
import type { Actor, BookingVisibility, Role, SuggestionStatus, Visibility } from '../types';

export type Action =
  | 'trip.view'
  | 'trip.settings.edit'
  | 'trip.complete'
  | 'trip.delete'
  | 'destination.manage'
  | 'category.manage'
  | 'suggestion.create'
  | 'suggestion.edit'
  | 'suggestion.delete'
  | 'suggestion.move_to_discussing'
  | 'suggestion.comment'
  | 'suggestion.vote'
  | 'suggestion.pre_agree'
  | 'invite.create.member'
  | 'invite.create.admin'
  | 'invite.revoke'
  | 'member.role.change'
  | 'member.remove'
  | 'itinerary.create.private'
  | 'itinerary.create.shared'
  | 'itinerary.edit'
  | 'booking.create.private'
  | 'booking.create.shared'
  | 'booking.edit'
  | 'booking.change_visibility';

export interface Resource {
  createdBy?: string;
  suggestionStatus?: SuggestionStatus;
  visibility?: Visibility | BookingVisibility;
  itemOwnerId?: string | null;
  targetRole?: Role;
}

const isAdminOrOwner = (actor: Actor): boolean => actor.role === 'owner' || actor.role === 'admin';
const isOwner = (actor: Actor): boolean => actor.role === 'owner';

export function can(actor: Actor, action: Action, resource: Resource = {}): boolean {
  switch (action) {
    case 'trip.view':
    case 'suggestion.create':
    case 'suggestion.comment':
    case 'itinerary.create.private':
    case 'booking.create.private':
    case 'booking.create.shared':
      return true;

    // Votes and pre-agreement lock once a suggestion is decided. Without a status, the check is skipped.
    case 'suggestion.vote':
    case 'suggestion.pre_agree':
      return resource.suggestionStatus === undefined || isOpenStatus(resource.suggestionStatus);

    case 'trip.settings.edit':
    case 'destination.manage':
    case 'category.manage':
    case 'suggestion.move_to_discussing':
    case 'invite.create.member':
    case 'itinerary.create.shared':
      return isAdminOrOwner(actor);

    case 'trip.complete':
    case 'trip.delete':
    case 'invite.create.admin':
    case 'member.role.change':
      return isOwner(actor);

    case 'suggestion.edit':
    case 'suggestion.delete':
      return (
        isAdminOrOwner(actor) ||
        (resource.createdBy === actor.userId && resource.suggestionStatus === 'proposed')
      );

    case 'invite.revoke':
      return isOwner(actor) || resource.createdBy === actor.userId;

    case 'member.remove':
      if (!resource.targetRole || resource.targetRole === 'owner') return false;
      if (isOwner(actor)) return true;
      return actor.role === 'admin' && resource.targetRole === 'member';

    case 'itinerary.edit':
    case 'booking.edit':
      if (resource.visibility === 'private') return resource.itemOwnerId === actor.userId;
      return isAdminOrOwner(actor) || resource.createdBy === actor.userId;

    case 'booking.change_visibility':
      return resource.itemOwnerId === actor.userId;
  }
}

/** Private items are visible only to their owner. No role overrides this. */
export function canViewItem(
  actor: Actor,
  item: { visibility: Visibility; ownerId: string | null },
): boolean {
  return item.visibility === 'shared' || item.ownerId === actor.userId;
}
