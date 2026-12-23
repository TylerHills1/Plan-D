import { useCallback, useEffect, useState } from 'react';
import { messageOf } from '../api/client';

interface LoadState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Loads data when `key` changes. `reload` refetches with the same key. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<LoadState<T>>({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    load().then(
      (data) => {
        if (active) setState({ data, error: null, loading: false });
      },
      (error: unknown) => {
        if (active) setState({ data: null, error: messageOf(error), loading: false });
      },
    );
    return () => {
      active = false;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { ...state, reload };
}
