import { describe, expect, it } from 'vitest';
import { decisionLimits, tally } from './tally';
import { isDecidedStatus, isOpenStatus, statusAfterComment } from './status';

describe('status rules', () => {
  it('treats proposed and discussing as open', () => {
    expect(isOpenStatus('proposed')).toBe(true);
    expect(isOpenStatus('discussing')).toBe(true);
    for (const status of ['approved', 'rejected', 'pre_agreed'] as const) {
      expect(isOpenStatus(status)).toBe(false);
      expect(isDecidedStatus(status)).toBe(true);
    }
  });

  it('moves proposed to discussing on comment, and leaves other statuses alone', () => {
    expect(statusAfterComment('proposed')).toBe('discussing');
    expect(statusAfterComment('discussing')).toBe('discussing');
    expect(statusAfterComment('approved')).toBe('approved');
    expect(statusAfterComment('pre_agreed')).toBe('pre_agreed');
  });
});

describe('decisionLimits', () => {
  it('matches the thresholds used by tally()', () => {
    expect(decisionLimits(6, { type: 'majority' })).toEqual({ required: 4, maxRejects: 2 });
    expect(decisionLimits(4, { type: 'unanimous' })).toEqual({ required: 4, maxRejects: 0 });
  });

  it('agrees with tally() at the decision boundary', () => {
    const { required, maxRejects } = decisionLimits(5, { type: 'majority' });
    const approve = Array<'approve'>(required).fill('approve');
    expect(tally(5, { type: 'majority' }, approve).decided).toBe('approved');
    const reject = Array<'reject'>(maxRejects + 1).fill('reject');
    expect(tally(5, { type: 'majority' }, reject).decided).toBe('rejected');
    expect(tally(5, { type: 'majority' }, reject.slice(1)).decided).toBeNull();
  });
});
