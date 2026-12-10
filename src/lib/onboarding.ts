// First-run flag for the welcome screen. Stored on the device only.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'skandx.onboarded.v1';

// null = not read yet, true = welcome seen, false = show welcome.
let state: boolean | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

let loading: Promise<void> | null = null;

/** Reads the flag once. A storage error is treated as "not seen" so the welcome still shows. */
export function loadOnboarded(): Promise<void> {
  if (!loading) {
    loading = AsyncStorage.getItem(KEY)
      .then((value) => {
        state = value === '1';
      })
      .catch(() => {
        state = false;
      })
      .finally(emit);
  }
  return loading;
}

/** Marks the welcome as seen. Updates the app at once; storage is best-effort. */
export async function markOnboarded(): Promise<void> {
  state = true;
  emit();
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    // The flag is already set for this session; the welcome may show again next launch.
  }
}

export function useOnboarded(): boolean | null {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
