import { useEffect, useState, type FormEvent } from 'react';
import { placeOptionLabel, type Category, type CreateSuggestionInput, type DestinationView } from '@plan-d/shared';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { Button, ErrorText, Field, Sheet } from '../../../components/ui';
import { categoryOptions } from '../../../lib/suggestions';
import { defaultCurrencyFor, toMinorUnits } from '../../../lib/currency';

interface SubmitSuggestionSheetProps {
  tripId: string;
  destinations: DestinationView[];
  homeCurrency: string;
  defaultDestinationId?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

const selectClass =
  'min-h-11 rounded-xl border border-border bg-surface px-3 text-base outline-none focus:border-primary';

function hostOf(link: string): string | null {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function SubmitSuggestionSheet({
  tripId,
  destinations,
  homeCurrency,
  defaultDestinationId,
  onClose,
  onSubmitted,
}: SubmitSuggestionSheetProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [link, setLink] = useState('');
  const [title, setTitle] = useState('');
  const [destinationId, setDestinationId] = useState(defaultDestinationId ?? destinations[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState(() =>
    destinationCurrency(defaultDestinationId ?? destinations[0]?.id ?? ''),
  );
  const [currencyTouched, setCurrencyTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function destinationCurrency(id: string): string {
    const destination = destinations.find((item) => item.id === id);
    return defaultCurrencyFor(destination?.place.countryCode, homeCurrency);
  }

  useEffect(() => {
    api.listCategories(tripId).then(setCategories, (err: unknown) => setError(messageOf(err)));
  }, [tripId]);

  useEffect(() => {
    if (!currencyTouched) setCurrency(destinationCurrency(destinationId));
    // Destination or home currency changes only reset the default until the user edits the field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinationId, homeCurrency, currencyTouched]);

  const options = categoryOptions(categories);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmedLink = link.trim();
    const host = trimmedLink ? hostOf(trimmedLink) : null;
    if (trimmedLink && !host) {
      setError('That link does not look right. Paste the full address, starting with https://');
      return;
    }
    const finalTitle = title.trim() || host || '';
    if (!finalTitle) {
      setError('Add a title or a link');
      return;
    }
    if (!categoryId) {
      setError('Pick a category');
      return;
    }

    const body: CreateSuggestionInput = {
      title: finalTitle,
      categoryId,
      imageUrls: [],
    };
    if (destinationId) body.destinationId = destinationId;
    if (trimmedLink) body.sourceUrl = trimmedLink;
    if (notes.trim()) body.description = notes.trim();
    if (price.trim()) {
      const amount = Number(price);
      const code = currency.trim().toUpperCase();
      if (!Number.isFinite(amount) || amount < 0 || !/^[A-Z]{3}$/.test(code)) {
        setError('Enter a price and a 3-letter currency code, such as JPY or AUD');
        return;
      }
      body.price = { minor: toMinorUnits(amount, code), currency: code };
    }

    setBusy(true);
    try {
      await api.createSuggestion(tripId, body);
      onSubmitted();
      onClose();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title="Add an idea" onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field
          label="Paste a link"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        <Field
          label="Title (optional if you paste a link)"
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
        />

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Category</span>
          <select className={selectClass} value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Choose a category</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Destination</span>
          <select className={selectClass} value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>
            <option value="">No destination yet</option>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>
                {placeOptionLabel(destination.place)}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field
            label="Price (optional)"
            inputMode="decimal"
            placeholder="0"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
          <Field
            label="Currency"
            maxLength={3}
            value={currency}
            onChange={(event) => {
              setCurrencyTouched(true);
              setCurrency(event.target.value.toUpperCase());
            }}
          />
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Notes (optional)</span>
          <textarea
            className="min-h-20 rounded-xl border border-border bg-surface px-3 py-2 text-base outline-none focus:border-primary"
            maxLength={4000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>

        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Share idea'}
        </Button>
      </form>
    </Sheet>
  );
}
