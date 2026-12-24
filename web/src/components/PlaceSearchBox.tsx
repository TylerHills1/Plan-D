import { useState, type RefObject } from 'react';
import { placeLabel, type GeocodeResult } from '@plan-d/shared';
import { api } from '../api/endpoints';
import { messageOf } from '../api/client';
import { Button, ErrorText } from './ui';

interface PlaceSearchBoxProps {
  placeholder: string;
  onPick: (result: GeocodeResult) => void | Promise<void>;
  inputRef?: RefObject<HTMLInputElement | null>;
  initialQuery?: string;
}

/** Searches only when submitted (Search button or Enter), to respect Nominatim's rate limit. */
export function PlaceSearchBox({ placeholder, onPick, inputRef, initialQuery = '' }: PlaceSearchBoxProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    const trimmed = query.trim();
    if (trimmed.length < 2 || busy || picking !== null) return;
    setBusy(true);
    setError(null);
    try {
      setResults(await api.geocode(trimmed));
    } catch (err) {
      setError(messageOf(err));
      setResults(null);
    } finally {
      setBusy(false);
    }
  }

  async function pick(result: GeocodeResult) {
    setPicking(result.providerRef);
    setError(null);
    try {
      await onPick(result);
      setResults(null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setPicking(null);
    }
  }

  const disabled = busy || picking !== null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2" role="search">
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void search();
          }}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-base outline-none focus:border-primary"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={disabled || query.trim().length < 2}
          onClick={() => void search()}
        >
          {busy ? 'Searching…' : 'Search'}
        </Button>
      </div>

      {error && <ErrorText>{error}</ErrorText>}
      {results && results.length === 0 && <p className="text-sm text-ink-muted">No places found. Try another name.</p>}
      {results && results.length > 0 && (
        <ul className="flex flex-col">
          {results.map((result) => (
            <li key={result.providerRef}>
              <button
                type="button"
                disabled={picking !== null}
                onClick={() => void pick(result)}
                className="flex w-full flex-col rounded-lg px-2 py-2 text-left hover:bg-canvas disabled:opacity-50"
              >
                <span className="font-medium">{placeLabel(result).primary}</span>
                {placeLabel(result).secondary && (
                  <span className="text-xs text-ink-muted">{placeLabel(result).secondary}</span>
                )}
                <span className="line-clamp-2 text-xs text-ink-muted">
                  <span className="capitalize">{result.level}</span> · {result.displayName}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
