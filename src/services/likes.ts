// Likes = the watchlist. Signed in: the existing Supabase `saved_properties` hooks (optimistic).
// Signed out: a device-local list, so the like button works before an account exists.
import { useCallback, useMemo } from 'react';

import { useToggleSaved, useWatchlistIds } from '@/hooks/queries';
import { setLocalLike, useLocalLikes } from '@/lib/localLikes';
import { useAuth } from '@/providers/AuthProvider';

export interface Likes {
  isLiked(id: string): boolean;
  setLiked(id: string, like: boolean): void;
  /** Liked ids, newest first. */
  ids: string[];
}

export function useLikes(): Likes {
  const { user } = useAuth();
  const { data: remote } = useWatchlistIds();
  const local = useLocalLikes();
  const toggleSaved = useToggleSaved();
  const { mutate } = toggleSaved;

  const ids = useMemo(() => (user ? (remote ?? []) : local), [user, remote, local]);
  const set = useMemo(() => new Set(ids), [ids]);

  const setLiked = useCallback(
    (id: string, like: boolean) => {
      if (user) mutate({ propertyId: id, save: like });
      else setLocalLike(id, like);
    },
    [user, mutate],
  );

  return { ids, isLiked: (id) => set.has(id), setLiked };
}
