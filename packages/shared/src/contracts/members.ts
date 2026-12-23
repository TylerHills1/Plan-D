import type { Role } from '../types';
import type { PlaceView } from './places';

export interface MemberView {
  userId: string;
  displayName: string;
  role: Role;
  joinedAt: string;
}

/** Personal travel details. Only the member themselves can read or change these. */
export interface MyTravel {
  departure: PlaceView | null;
  arrival: PlaceView | null;
}
