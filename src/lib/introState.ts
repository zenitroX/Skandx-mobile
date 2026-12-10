// Remembers whether the intro has played before, so later launches get the short version.
// Same pattern as onboarding.ts: read once, keep in memory, best-effort storage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'skandx.introSeen.v1';

// null = not read yet.
let seen: boolean | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

let loading: Promise<void> | null = null;

/** Reads the flag once. A storage error counts as "seen" so a broken store never replays the long intro. */
export function loadIntroSeen(): Promise<void> {
  if (!loading) {
    loading = AsyncStorage.getItem(KEY)
      .then((v) => {
        seen = v === '1';
      })
      .catch(() => {
        seen = true;
      })
      .finally(emit);
  }
  return loading;
}

export function markIntroSeen(): void {
  seen = true;
  emit();
  AsyncStorage.setItem(KEY, '1').catch(() => {});
}

export function useIntroSeen(): boolean | null {
  return useSyncExternalStore(subscribe, () => seen, () => seen);
}
