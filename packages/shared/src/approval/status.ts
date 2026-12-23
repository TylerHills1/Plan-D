import type { SuggestionStatus } from '../types';

/** Statuses where votes and pre-agreement are still open. Decided suggestions never reopen. */
export function isOpenStatus(status: SuggestionStatus): boolean {
  return status === 'proposed' || status === 'discussing';
}

export function isDecidedStatus(status: SuggestionStatus): boolean {
  return !isOpenStatus(status);
}

/** The first comment moves a proposed suggestion into discussion. Other statuses stay as they are. */
export function statusAfterComment(status: SuggestionStatus): SuggestionStatus {
  return status === 'proposed' ? 'discussing' : status;
}
