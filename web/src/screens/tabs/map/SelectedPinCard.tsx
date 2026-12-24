import { appleMapsDirectionsUrl, googleMapsDirectionsUrl } from '@plan-d/shared';
import { Map as MapIcon, Navigation, Wallet, X } from 'lucide-react';
import { Badge, type BadgeTone } from '../../../components/ui';
import { usePriceText, type MoneyPrice } from '../../../lib/currency';

export type SelectedPinKind = 'destination' | 'suggestion' | 'booking' | 'plan' | 'private';

export interface SelectedPin {
  kind: SelectedPinKind;
  badge: string;
  title: string;
  subtitle?: string | null;
  details: string[];
  price: MoneyPrice | null;
  reference?: string | null;
  place: { lat: number; lng: number } | null;
  actionLabel: string;
  onAction: () => void;
}

const TONE_BY_KIND: Record<SelectedPinKind, BadgeTone> = {
  destination: 'forest',
  suggestion: 'terracotta',
  booking: 'sky',
  plan: 'forest',
  private: 'violet',
};

const DIRECTION_LINK =
  'inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-[12px] font-semibold text-ink transition hover:border-ink/15 hover:bg-canvas';

export function SelectedPinCard({
  pin,
  homeCurrency,
  onClose,
}: {
  pin: SelectedPin;
  homeCurrency: string;
  onClose: () => void;
}) {
  const priceText = usePriceText(pin.price, homeCurrency);
  const details = pin.details.filter(Boolean).join(' · ');

  return (
    <section
      aria-live="polite"
      aria-label="Selected pin"
      className="pin-card-in absolute inset-x-0 bottom-[88px] z-30 mx-auto w-full max-w-md px-3"
    >
      <div className="overflow-hidden rounded-[24px] border border-border bg-surface shadow-float">
        <div className="flex items-start gap-3 px-4 pb-3.5 pt-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={TONE_BY_KIND[pin.kind]}>{pin.badge}</Badge>
              {pin.reference && (
                <span
                  aria-label={`Reference ${pin.reference}`}
                  className="inline-flex items-center rounded-full border border-border bg-canvas px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.02em] tabular-nums text-ink"
                >
                  REF {pin.reference}
                </span>
              )}
            </div>

            <h3 className="mt-2 text-[17px] font-extrabold leading-snug tracking-[-0.025em] text-ink">
              {pin.title}
            </h3>
            {pin.subtitle && (
              <p className="mt-0.5 text-[13px] font-semibold leading-snug text-ink-muted">{pin.subtitle}</p>
            )}
            {details && (
              <p className="mt-2 line-clamp-2 text-[12px] font-medium leading-relaxed text-ink-muted">{details}</p>
            )}
            {priceText && (
              <p className="tnum mt-2 flex items-center gap-1.5 font-mono text-[12px] font-semibold leading-snug text-ink">
                <Wallet size={13} strokeWidth={1.75} className="shrink-0 text-highlight" aria-hidden="true" />
                {priceText}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close selected pin"
            className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="border-t border-border/80 bg-canvas/55 p-3">
          {pin.place && (
            <div className="mb-2 flex gap-2">
              <a
                href={appleMapsDirectionsUrl(pin.place)}
                target="_blank"
                rel="noopener noreferrer"
                className={DIRECTION_LINK}
              >
                <MapIcon size={14} strokeWidth={1.75} className="text-highlight" aria-hidden="true" />
                Apple Maps
              </a>
              <a
                href={googleMapsDirectionsUrl(pin.place)}
                target="_blank"
                rel="noopener noreferrer"
                className={DIRECTION_LINK}
              >
                <Navigation size={14} strokeWidth={1.75} className="text-highlight" aria-hidden="true" />
                Google Maps
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={pin.onAction}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold tracking-[-0.01em] text-primary-ink shadow-[0_8px_18px_-12px_rgba(20,20,19,0.75)] transition hover:bg-primary/90 active:bg-primary/90"
          >
            {pin.actionLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
