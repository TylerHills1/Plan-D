import type { Threshold, VoteValue } from '../types';

export interface TallyResult {
  approvals: number;
  rejects: number;
  required: number;
  decided: 'approved' | 'rejected' | null;
}

export function requiredApprovals(eligible: number, threshold: Threshold): number {
  switch (threshold.type) {
    case 'unanimous':
      return eligible;
    case 'majority':
      return Math.floor(eligible / 2) + 1;
    case 'fixed':
      return Math.min(threshold.value ?? eligible, eligible);
  }
}

/**
 * The two numbers that decide a suggestion. The Worker passes them into the
 * guarded D1 update, so SQL applies the same rule as `tally()`.
 * Approved when approvals >= required. Rejected when rejects > maxRejects.
 */
export function decisionLimits(eligible: number, threshold: Threshold): { required: number; maxRejects: number } {
  const required = requiredApprovals(eligible, threshold);
  return { required, maxRejects: eligible - required };
}

/**
 * `votes` must contain only votes from active members (eligible voters).
 * Decided once approvals reach the required count, or once rejects make it impossible.
 */
export function tally(eligible: number, threshold: Threshold, votes: VoteValue[]): TallyResult {
  const { required, maxRejects } = decisionLimits(eligible, threshold);
  const approvals = votes.filter((vote) => vote === 'approve').length;
  const rejects = votes.filter((vote) => vote === 'reject').length;

  let decided: TallyResult['decided'] = null;
  if (eligible > 0) {
    if (approvals >= required) decided = 'approved';
    else if (rejects > maxRejects) decided = 'rejected';
  }

  return { approvals, rejects, required, decided };
}
