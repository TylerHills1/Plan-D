/** Country (ISO 3166-1 alpha-2) to its main currency (ISO 4217). Unknown countries return null. */
const COUNTRY_CURRENCY: Record<string, string> = {
  AE: 'AED', AU: 'AUD', BR: 'BRL', CA: 'CAD', CH: 'CHF', CN: 'CNY', CZ: 'CZK', DK: 'DKK',
  GB: 'GBP', HK: 'HKD', HU: 'HUF', ID: 'IDR', IL: 'ILS', IN: 'INR', JP: 'JPY', KR: 'KRW',
  MX: 'MXN', MY: 'MYR', NO: 'NOK', NZ: 'NZD', PH: 'PHP', PL: 'PLN', SE: 'SEK', SG: 'SGD',
  TH: 'THB', TR: 'TRY', TW: 'TWD', US: 'USD', VN: 'VND', ZA: 'ZAR',
  AT: 'EUR', BE: 'EUR', CY: 'EUR', DE: 'EUR', EE: 'EUR', ES: 'EUR', FI: 'EUR', FR: 'EUR', GR: 'EUR',
  HR: 'EUR', IE: 'EUR', IT: 'EUR', LT: 'EUR', LU: 'EUR', LV: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR',
  SI: 'EUR', SK: 'EUR',
};

export function currencyForCountry(countryCode: string | null | undefined): string | null {
  if (!countryCode) return null;
  return COUNTRY_CURRENCY[countryCode.toUpperCase()] ?? null;
}

/** Region from a BCP 47 locale such as en-AU, mapped to a currency. Null when the locale has no region. */
export function homeCurrencyFromLocale(locale: string): string | null {
  try {
    const region = new Intl.Locale(locale).maximize().region;
    return currencyForCountry(region);
  } catch {
    return null;
  }
}

/** Minor-unit digits for a currency (JPY 0, AUD 2). Falls back to 2 for unknown codes. */
export function currencyDigits(currency: string): number {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/** Rates from Frankfurter: `rates[to]` is how many `to` units one `from` unit buys. */
export function rateBetween(
  from: string,
  to: string,
  rates: Record<string, number> | null,
): number | null {
  if (from === to) return 1;
  return rates?.[to] ?? null;
}

/** Converts a major-unit amount (for example 15000 JPY) into the target currency's major units. */
export function convertMajor(amount: number, rate: number): number {
  return amount * rate;
}

/**
 * Converts minor units between currencies using a rate table whose base is `from`.
 * Returns null when the target rate is missing. Uses each currency's minor-unit digits.
 */
export function convertMinor(
  minor: number,
  from: string,
  to: string,
  rates: Record<string, number> | null,
): number | null {
  const rate = rateBetween(from, to, rates);
  if (rate === null) return null;
  if (from === to) return minor;
  const major = minor / 10 ** currencyDigits(from);
  return Math.round(convertMajor(major, rate) * 10 ** currencyDigits(to));
}

export interface Rates {
  base: string;
  date: string;
  rates: Record<string, number>;
}
