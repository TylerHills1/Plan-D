import { describe, expect, it } from 'vitest';
import { placeLabel } from './labels';

describe('placeLabel', () => {
  it('shows the local name first and the English name beneath', () => {
    expect(placeLabel({ name: 'Tokyo', localName: '東京都' })).toEqual({ primary: '東京都', secondary: 'Tokyo' });
  });

  it('shows one line when there is no local name', () => {
    expect(placeLabel({ name: 'Tokyo' })).toEqual({ primary: 'Tokyo', secondary: null });
    expect(placeLabel({ name: 'Tokyo', localName: null })).toEqual({ primary: 'Tokyo', secondary: null });
  });

  it('avoids a duplicate line when both names are identical', () => {
    expect(placeLabel({ name: 'Paris', localName: 'Paris' })).toEqual({ primary: 'Paris', secondary: null });
  });
});
