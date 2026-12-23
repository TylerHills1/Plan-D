import { describe, expect, it } from 'vitest';
import { requiredApprovals, tally } from './tally';

const approve = (n: number) => Array<'approve'>(n).fill('approve');
const reject = (n: number) => Array<'reject'>(n).fill('reject');

describe('requiredApprovals', () => {
  it('uses every eligible voter for unanimous', () => {
    expect(requiredApprovals(6, { type: 'unanimous' })).toBe(6);
  });

  it('uses a strict majority', () => {
    expect(requiredApprovals(6, { type: 'majority' })).toBe(4);
    expect(requiredApprovals(5, { type: 'majority' })).toBe(3);
  });

  it('caps a fixed count at the number of eligible voters', () => {
    expect(requiredApprovals(6, { type: 'fixed', value: 5 })).toBe(5);
    expect(requiredApprovals(3, { type: 'fixed', value: 5 })).toBe(3);
  });
});

describe('tally', () => {
  it('approves once a majority is reached', () => {
    const result = tally(6, { type: 'majority' }, [...approve(4), ...reject(1)]);
    expect(result).toEqual({ approvals: 4, rejects: 1, required: 4, decided: 'approved' });
  });

  it('stays undecided while votes are still open', () => {
    const result = tally(6, { type: 'majority' }, [...approve(2), ...reject(1)]);
    expect(result.decided).toBeNull();
  });

  it('rejects unanimous decisions on the first rejection', () => {
    expect(tally(3, { type: 'unanimous' }, [...approve(2), ...reject(1)]).decided).toBe('rejected');
  });

  it('rejects a fixed threshold once it can no longer be reached', () => {
    expect(tally(6, { type: 'fixed', value: 5 }, [...approve(4), ...reject(2)]).decided).toBe(
      'rejected',
    );
    expect(tally(6, { type: 'fixed', value: 5 }, [...approve(4), ...reject(1)]).decided).toBeNull();
  });

  it('stays undecided with no eligible voters', () => {
    expect(tally(0, { type: 'majority' }, []).decided).toBeNull();
  });
});
