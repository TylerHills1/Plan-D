import type { MoneyPrice } from '../lib/currency';
import { usePriceText } from '../lib/currency';

interface MoneyProps {
  price: MoneyPrice | null | undefined;
  homeCurrency: string;
  className?: string;
}

/** Shows the original price plus a home-currency estimate when rates are available. */
export function Money({ price, homeCurrency, className }: MoneyProps) {
  const text = usePriceText(price, homeCurrency);
  if (!text) return null;
  return <span className={className}>{text}</span>;
}
