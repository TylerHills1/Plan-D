import type { Role } from '../types';

export interface InviteView {
  id: string;
  role: Role;
  createdBy: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
}

/** The raw token is returned only once, at creation. It is never stored. */
export interface CreatedInvite extends InviteView {
  token: string;
  path: string;
}
