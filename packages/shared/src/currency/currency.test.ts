import { describe, expect, it } from 'vitest';
import { convertMajor, convertMinor, currencyForCountry, homeCurrencyFromLocale, rateBetween } from './index';
import { placeOptionLabel } from '../places/labels';

describe('currency lookup', () => {
  it('maps countries to their currency, case-insensitively', () => {
    expect(currencyForCountry('JP')).toBe('JPY');
    expect(currencyForCountry('au')).toBe('AUD');
    expect(currencyForCountry('FR')).toBe('EUR');
  });

  it('returns null for unknown or missing countries', () => {
    expect(currencyForCountry(null)).toBeNull();
    expect(currencyForCountry('XX')).toBeNull();
  });

  it('derives a home currency from a locale region', () => {
    expect(homeCurrencyFromLocale('en-NZ')).toBe('NZD');
    expect(homeCurrencyFromLocale('ja-JP')).toBe('JPY');
  });
});

describe('conversion', () => {
  it('uses rate 1 for the same currency and looks up other currencies in the rate table', () => {
    expect(rateBetween('JPY', 'JPY', null)).toBe(1);
    expect(rateBetween('JPY', 'AUD', { AUD: 0.0096 })).toBe(0.0096);
    expect(rateBetween('JPY', 'XYZ', { AUD: 0.0096 })).toBeNull();
    expect(rateBetween('JPY', 'AUD', null)).toBeNull();
  });

  it('converts major units by the rate', () => {
    expect(convertMajor(15000, 0.0096328)).toBeCloseTo(144.49, 2);
  });

  it('converts minor units between currencies with different decimal places', () => {
    expect(convertMinor(15000, 'JPY', 'JPY', null)).toBe(15000);
    expect(convertMinor(15000, 'JPY', 'AUD', { AUD: 0.0096328 })).toBe(14449);
    expect(convertMinor(15000, 'JPY', 'XYZ', { AUD: 0.0096328 })).toBeNull();
  });
});

describe('placeOptionLabel', () => {
  it('shows the native name first, then the English name, when they differ', () => {
    expect(placeOptionLabel({ name: 'Tokyo', localName: '東京都' })).toBe('東京都 — Tokyo');
  });

  it('shows only the name when there is no separate native name', () => {
    expect(placeOptionLabel({ name: 'Tokyo' })).toBe('Tokyo');
    expect(placeOptionLabel({ name: 'Tokyo', localName: 'Tokyo' })).toBe('Tokyo');
  });
});
