import { useMemo, useState } from 'react';
import { ChevronRight, Coins } from 'lucide-react';
import { api } from '../../api/endpoints';
import { messageOf } from '../../api/client';
import { supportedCurrencies } from '../../lib/currency';
import { ErrorText, SettingsRow } from '../../components/ui';

interface HomeCurrencySectionProps {
  explicitCurrency: string | null;
  effectiveCurrency: string;
  onChanged: () => void;
}

/** Personal setting. Stored on the user, so it follows them across trips. */
export function HomeCurrencySection({ explicitCurrency, effectiveCurrency, onChanged }: HomeCurrencySectionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currencies = useMemo(() => {
    const base = supportedCurrencies();
    if (explicitCurrency && !base.includes(explicitCurrency)) return [explicitCurrency, ...base].sort();
    return base;
  }, [explicitCurrency]);

  async function change(value: string) {
    setBusy(true);
    setError(null);
    try {
      await api.updateAccount({ homeCurrency: value || null });
      onChanged();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SettingsRow
        icon={Coins}
        tone="amber"
        label="Home currency"
        trailing={
          <span className="relative flex items-center">
            <select
              aria-label="Home currency"
              value={explicitCurrency ?? ''}
              disabled={busy}
              onChange={(event) => void change(event.target.value)}
              className="tnum max-w-[9.5rem] cursor-pointer appearance-none truncate rounded-lg bg-transparent py-1.5 pl-2 pr-6 text-right font-mono text-[13px] font-semibold text-ink-muted outline-none transition hover:text-ink focus-visible:text-ink disabled:cursor-default disabled:opacity-50"
            >
              <option value="">Default{effectiveCurrency ? ` (${effectiveCurrency})` : ''}</option>
              {currencies.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="pointer-events-none absolute right-0 text-ink-muted"
              aria-hidden="true"
            />
          </span>
        }
      />
      {error && (
        <div className="px-4 py-3">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </>
  );
}
