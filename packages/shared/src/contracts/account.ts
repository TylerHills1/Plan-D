import type { Rates } from '../currency';

export interface AccountView {
  homeCurrency: string | null;
}

export interface RatesResponse extends Rates {
  cached: boolean;
}
