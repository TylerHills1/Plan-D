import { useEffect, useState } from 'react';
import {
  convertMinor,
  currencyDigits,
  currencyForCountry,
  homeCurrencyFromLocale,
  type Rates,
} from '@plan-d/shared';
import { api } from '../api/endpoints';
import { usePreferences } from './preferences';

export { currencyDigits };

export function toMinorUnits(amount: number, currency: string): number {
  return Math.round(amount * 10 ** currencyDigits(currency));
}

export function formatMoney(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(
      minor / 10 ** currencyDigits(currency),
    );
  } catch {
    return `${(minor / 10 ** currencyDigits(currency)).toFixed(currencyDigits(currency))} ${currency}`;
  }
}

/** Server setting first, otherwise derive from the browser locale. Empty string when neither is known. */
export function resolveHomeCurrency(serverValue: string | null | undefined): string {
  if (serverValue) return serverValue;
  if (typeof navigator === 'undefined') return '';
  return homeCurrencyFromLocale(navigator.language) ?? '';
}

const FALLBACK_CURRENCIES = [
  'AUD', 'BRL', 'CAD', 'CHF', 'CNY', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'IDR', 'ILS', 'INR',
  'ISK', 'JPY', 'KRW', 'MXN', 'MYR', 'NOK', 'NZD', 'PHP', 'PLN', 'RON', 'SEK', 'SGD', 'THB', 'TRY',
  'USD', 'ZAR',
];

/** Currencies supported by the free Frankfurter (ECB) feed, sorted alphabetically. */
export function supportedCurrencies(): string[] {
  return [...FALLBACK_CURRENCIES].sort();
}

const rateCache = new Map<string, Rates>();
const rateRequests = new Map<string, Promise<Rates>>();

function loadRates(base: string): Promise<Rates> {
  const cached = rateCache.get(base);
  if (cached) return Promise.resolve(cached);
  const pending = rateRequests.get(base);
  if (pending) return pending;

  const request = api
    .getRates(base)
    .then((response) => {
      const rates: Rates = { base: response.base, date: response.date, rates: response.rates };
      rateCache.set(base, rates);
      rateRequests.delete(base);
      return rates;
    })
    .catch((error: unknown) => {
      rateRequests.delete(base);
      throw error;
    });
  rateRequests.set(base, request);
  return request;
}

export function useRates(base: string | null | undefined): Rates | null {
  const [rates, setRates] = useState<Rates | null>(() => (base ? (rateCache.get(base) ?? null) : null));

  useEffect(() => {
    if (!base) {
      setRates(null);
      return;
    }
    const cached = rateCache.get(base);
    if (cached) {
      setRates(cached);
      return;
    }
    let active = true;
    setRates(null);
    loadRates(base).then(
      (next) => {
        if (active) setRates(next);
      },
      () => {
        if (active) setRates(null);
      },
    );
    return () => {
      active = false;
    };
  }, [base]);

  return rates;
}

export interface MoneyPrice {
  minor: number;
  currency: string;
}

/** Returns `¥15,000 JPY` or `¥15,000 JPY · ≈ $148 AUD` when a conversion is available. */
export function formatPrice(
  price: MoneyPrice,
  homeCurrency: string,
  rates: Rates | null,
  showConversion = true,
): string {
  const original = `${formatMoney(price.minor, price.currency)} ${price.currency}`;
  if (!showConversion) return original;
  if (!homeCurrency || homeCurrency === price.currency) return original;
  if (!rates || rates.base !== price.currency) return original;
  const converted = convertMinor(price.minor, price.currency, homeCurrency, rates.rates);
  if (converted === null) return original;
  return `${original} · ≈ ${formatMoney(converted, homeCurrency)} ${homeCurrency}`;
}

/** Convenience hook for components that display one price at a time. */
export function usePriceText(price: MoneyPrice | null | undefined, homeCurrency: string): string | null {
  const [preferences] = usePreferences();
  const showConversion = preferences.showCurrencyConversions;
  const base = showConversion && price && homeCurrency && price.currency !== homeCurrency ? price.currency : null;
  const rates = useRates(base);
  return price ? formatPrice(price, homeCurrency, rates, showConversion) : null;
}

/** Default currency for a new item: the destination's local currency, else the viewer's home currency. */
export function defaultCurrencyFor(
  destinationCountryCode: string | null | undefined,
  homeCurrency: string,
): string {
  return currencyForCountry(destinationCountryCode) ?? homeCurrency;
}
