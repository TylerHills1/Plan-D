import type { SuggestionStatus } from '../types';

/** Only agreed ideas can become itinerary items or be linked from a booking. */
export function isAgreedSuggestion(status: SuggestionStatus): boolean {
  return status === 'approved' || status === 'pre_agreed';
}
