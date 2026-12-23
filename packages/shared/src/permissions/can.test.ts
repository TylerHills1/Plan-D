import { describe, expect, it } from 'vitest';
import { can, canViewItem } from './can';
import type { Actor, Role } from '../types';

const actor = (role: Role, userId = `${role}-id`): Actor => ({ userId, tripId: 'trip-1', role });

const owner = actor('owner');
const admin = actor('admin');
const member = actor('member');

describe('trip and content', () => {
  it('lets every member view the trip', () => {
    expect([owner, admin, member].every((a) => can(a, 'trip.view'))).toBe(true);
  });

  it('lets only the owner delete the trip', () => {
    expect(can(owner, 'trip.delete')).toBe(true);
    expect(can(admin, 'trip.delete')).toBe(false);
    expect(can(member, 'trip.delete')).toBe(false);
  });

  it('lets owner and admin edit settings, but not members', () => {
    expect(can(owner, 'trip.settings.edit')).toBe(true);
    expect(can(admin, 'trip.settings.edit')).toBe(true);
    expect(can(member, 'trip.settings.edit')).toBe(false);
  });

  it('lets only the owner complete the trip', () => {
    expect(can(owner, 'trip.complete')).toBe(true);
    expect(can(admin, 'trip.complete')).toBe(false);
    expect(can(member, 'trip.complete')).toBe(false);
  });

  it('lets owner and admin manage destinations and categories', () => {
    for (const action of ['destination.manage', 'category.manage'] as const) {
      expect(can(owner, action)).toBe(true);
      expect(can(admin, action)).toBe(true);
      expect(can(member, action)).toBe(false);
    }
  });
});

describe('suggestions', () => {
  it('lets any member create, comment, vote and pre-agree', () => {
    for (const action of [
      'suggestion.create',
      'suggestion.comment',
      'suggestion.vote',
      'suggestion.pre_agree',
    ] as const) {
      expect(can(member, action)).toBe(true);
    }
  });

  it('lets the contributor edit only while proposed', () => {
    const resource = { createdBy: member.userId, suggestionStatus: 'proposed' as const };
    expect(can(member, 'suggestion.edit', resource)).toBe(true);
    expect(can(member, 'suggestion.edit', { ...resource, suggestionStatus: 'discussing' })).toBe(false);
  });

  it('stops other members editing someone else\'s suggestion', () => {
    const resource = { createdBy: 'someone-else', suggestionStatus: 'proposed' as const };
    expect(can(member, 'suggestion.edit', resource)).toBe(false);
  });

  it('lets owner and admin edit any suggestion', () => {
    const resource = { createdBy: 'someone-else', suggestionStatus: 'approved' as const };
    expect(can(owner, 'suggestion.edit', resource)).toBe(true);
    expect(can(admin, 'suggestion.edit', resource)).toBe(true);
  });
});

describe('suggestion decisions', () => {
  it('locks votes and pre-agreement once a suggestion is decided', () => {
    for (const status of ['approved', 'rejected', 'pre_agreed'] as const) {
      expect(can(member, 'suggestion.vote', { suggestionStatus: status })).toBe(false);
      expect(can(member, 'suggestion.pre_agree', { suggestionStatus: status })).toBe(false);
    }
  });

  it('keeps votes and pre-agreement open while proposed or discussing', () => {
    for (const status of ['proposed', 'discussing'] as const) {
      expect(can(member, 'suggestion.vote', { suggestionStatus: status })).toBe(true);
      expect(can(member, 'suggestion.pre_agree', { suggestionStatus: status })).toBe(true);
    }
  });

  it('keeps comments open after a decision', () => {
    expect(can(member, 'suggestion.comment', { suggestionStatus: 'approved' })).toBe(true);
    expect(can(member, 'suggestion.comment', { suggestionStatus: 'pre_agreed' })).toBe(true);
  });

  it('lets only owner and admin move a suggestion to discussing', () => {
    expect(can(owner, 'suggestion.move_to_discussing')).toBe(true);
    expect(can(admin, 'suggestion.move_to_discussing')).toBe(true);
    expect(can(member, 'suggestion.move_to_discussing')).toBe(false);
  });

  it('lets the contributor delete only while proposed, and admins delete any', () => {
    const own = { createdBy: member.userId, suggestionStatus: 'proposed' as const };
    expect(can(member, 'suggestion.delete', own)).toBe(true);
    expect(can(member, 'suggestion.delete', { ...own, suggestionStatus: 'discussing' })).toBe(false);
    expect(can(admin, 'suggestion.delete', { createdBy: 'someone-else', suggestionStatus: 'approved' })).toBe(true);
  });
});

describe('invites', () => {
  it('lets owner and admin issue member invites', () => {
    expect(can(owner, 'invite.create.member')).toBe(true);
    expect(can(admin, 'invite.create.member')).toBe(true);
    expect(can(member, 'invite.create.member')).toBe(false);
  });

  it('lets only the owner issue admin invites', () => {
    expect(can(owner, 'invite.create.admin')).toBe(true);
    expect(can(admin, 'invite.create.admin')).toBe(false);
  });

  it('lets the issuer or the owner revoke an invite', () => {
    expect(can(owner, 'invite.revoke', { createdBy: 'x' })).toBe(true);
    expect(can(admin, 'invite.revoke', { createdBy: admin.userId })).toBe(true);
    expect(can(admin, 'invite.revoke', { createdBy: 'x' })).toBe(false);
  });
});

describe('members', () => {
  it('lets only the owner change roles', () => {
    expect(can(owner, 'member.role.change')).toBe(true);
    expect(can(admin, 'member.role.change')).toBe(false);
  });

  it('lets the owner remove anyone except the owner', () => {
    expect(can(owner, 'member.remove', { targetRole: 'admin' })).toBe(true);
    expect(can(owner, 'member.remove', { targetRole: 'member' })).toBe(true);
    expect(can(owner, 'member.remove', { targetRole: 'owner' })).toBe(false);
  });

  it('lets admins remove members only', () => {
    expect(can(admin, 'member.remove', { targetRole: 'member' })).toBe(true);
    expect(can(admin, 'member.remove', { targetRole: 'admin' })).toBe(false);
    expect(can(admin, 'member.remove', { targetRole: 'owner' })).toBe(false);
  });

  it('stops members removing anyone', () => {
    expect(can(member, 'member.remove', { targetRole: 'member' })).toBe(false);
  });
});

describe('itinerary and bookings', () => {
  it('lets any member create private items and bookings, but only owner and admin create shared items', () => {
    expect(can(member, 'itinerary.create.private')).toBe(true);
    expect(can(member, 'itinerary.create.shared')).toBe(false);
    expect(can(member, 'booking.create.shared')).toBe(true);
  });

  it('lets only the creator change a booking\'s visibility', () => {
    const resource = { visibility: 'shared_all' as const, itemOwnerId: member.userId, createdBy: member.userId };
    expect(can(member, 'booking.change_visibility', resource)).toBe(true);
    expect(can(admin, 'booking.change_visibility', resource)).toBe(false);
  });

  it('lets only the item owner edit a private item, with no admin override', () => {
    const resource = { visibility: 'private' as const, itemOwnerId: member.userId };
    expect(can(member, 'itinerary.edit', resource)).toBe(true);
    expect(can(owner, 'itinerary.edit', resource)).toBe(false);
    expect(can(admin, 'booking.edit', resource)).toBe(false);
  });

  it('lets owner, admin or creator edit a shared item', () => {
    const resource = { visibility: 'shared' as const, itemOwnerId: null, createdBy: member.userId };
    expect(can(member, 'itinerary.edit', resource)).toBe(true);
    expect(can(admin, 'itinerary.edit', { ...resource, createdBy: 'x' })).toBe(true);
    expect(can(member, 'itinerary.edit', { ...resource, createdBy: 'x' })).toBe(false);
  });
});

describe('private item isolation', () => {
  it('shows shared items to everyone', () => {
    expect(canViewItem(member, { visibility: 'shared', ownerId: null })).toBe(true);
  });

  it('shows private items only to their owner', () => {
    const item = { visibility: 'private' as const, ownerId: member.userId };
    expect(canViewItem(member, item)).toBe(true);
    expect(canViewItem(owner, item)).toBe(false);
    expect(canViewItem(admin, item)).toBe(false);
  });
});
