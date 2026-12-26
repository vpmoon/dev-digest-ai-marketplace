import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SearchIndex } from './types';

type IndexState =
  | { status: 'loading' }
  | { status: 'ready'; index: SearchIndex }
  | { status: 'error'; message: string };

const IndexCtx = createContext<IndexState>({ status: 'loading' });

const INDEX_URL = `${import.meta.env.BASE_URL}search-index.json`;

export function IndexProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<IndexState>({ status: 'loading' });

  useEffect(() => {
    fetch(INDEX_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<SearchIndex>;
      })
      .then((index) => setState({ status: 'ready', index }))
      .catch((err: Error) => setState({ status: 'error', message: err.message }));
  }, []);

  return <IndexCtx.Provider value={state}>{children}</IndexCtx.Provider>;
}

export function useIndex() {
  return useContext(IndexCtx);
}
