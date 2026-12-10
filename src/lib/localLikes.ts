// Likes for signed-out users, kept on the device. Signed-in users use the Supabase watchlist
// (see services/likes.ts); nothing here talks to the network.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'skandx.localLikes.v1';

/** Adds or removes `id`, newest first. Pure, for tests. */
export function toggleId(list: readonly string[], id: string, like: boolean): string[] {
  const rest = list.filter((x) => x !== id);
  return like ? [id, ...rest] : rest;
}

let ids: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  if (!loaded) {
    loaded = true;
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const parsed: unknown = v ? JSON.parse(v) : [];
        if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === 'string');
        emit();
      })
      .catch(() => {});
  }
  return () => {
    listeners.delete(l);
  };
};

export function setLocalLike(id: string, like: boolean): void {
  ids = toggleId(ids, id, like);
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(ids)).catch(() => {});
}

export function useLocalLikes(): string[] {
  return useSyncExternalStore(subscribe, () => ids, () => ids);
}
