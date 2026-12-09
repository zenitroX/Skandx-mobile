import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export const MAX_COMPARE = 3;
const STORAGE_KEY = 'skandx.compare.v1';

interface CompareContextValue {
  ids: string[];
  has(id: string): boolean;
  /** Returns false when the list is full. */
  toggle(id: string): boolean;
  remove(id: string): void;
  clear(): void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setIds(parsed.filter((x) => typeof x === 'string').slice(0, MAX_COMPARE));
      })
      .catch(() => {});
  }, []);

  const persist = useCallback((next: string[]) => {
    setIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const value = useMemo<CompareContextValue>(
    () => ({
      ids,
      has: (id) => ids.includes(id),
      toggle: (id) => {
        if (ids.includes(id)) {
          persist(ids.filter((x) => x !== id));
          return true;
        }
        if (ids.length >= MAX_COMPARE) return false;
        persist([...ids, id]);
        return true;
      },
      remove: (id) => persist(ids.filter((x) => x !== id)),
      clear: () => persist([]),
    }),
    [ids, persist],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
