import { describe, expect, it } from 'vitest';
import { parseInput } from './parse';
import { createCategorySchema } from './categories';
import { suggestionListQuerySchema, updateSuggestionSchema } from './suggestions';

describe('updateSuggestionSchema', () => {
  it('accepts a move to discussing', () => {
    expect(parseInput(updateSuggestionSchema, { status: 'discussing' }).ok).toBe(true);
  });

  it('rejects any other status, so decisions go through votes only', () => {
    expect(parseInput(updateSuggestionSchema, { status: 'approved' }).ok).toBe(false);
  });

  it('rejects an empty update', () => {
    expect(parseInput(updateSuggestionSchema, {}).ok).toBe(false);
  });

  it('allows clearing optional fields with null', () => {
    expect(parseInput(updateSuggestionSchema, { description: null, price: null }).ok).toBe(true);
  });
});

describe('suggestionListQuerySchema', () => {
  it('rejects unknown statuses', () => {
    expect(parseInput(suggestionListQuerySchema, { status: 'maybe' }).ok).toBe(false);
    expect(parseInput(suggestionListQuerySchema, { status: 'proposed' }).ok).toBe(true);
  });
});

describe('createCategorySchema', () => {
  it('trims names and rejects blanks', () => {
    const result = parseInput(createCategorySchema, { name: '  Tours  ' });
    expect(result.ok && result.data.name).toBe('Tours');
    expect(parseInput(createCategorySchema, { name: '   ' }).ok).toBe(false);
  });
});
