export interface ParsedFlightNumber {
  /** Two-character IATA carrier code, uppercase, for example QF or 9W. */
  carrier: string;
  /** Flight number without leading zeros, for example 79. */
  number: string;
  /** Normalised code, for example QF79. */
  code: string;
}

/** Parses "QF79", "qf 79", "JL-52", "NH880" or "JQ11". Returns null when the text is not a flight number. */
export function parseFlightNumber(input: string): ParsedFlightNumber | null {
  const compact = input.toUpperCase().replace(/[\s-]+/g, '');
  const match = /^([A-Z0-9]{2})(\d{1,4})$/.exec(compact);
  if (!match) return null;
  const carrier = match[1] ?? '';
  const digits = match[2] ?? '';
  if (!/[A-Z]/.test(carrier)) return null;
  const number = String(Number(digits));
  return { carrier, number, code: `${carrier}${number}` };
}
