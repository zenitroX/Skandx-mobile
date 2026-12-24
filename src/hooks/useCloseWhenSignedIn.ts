import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useAuth } from '@/providers/AuthProvider';

/**
 * Closes an auth screen once a user is signed in, returning to wherever it was opened from.
 * Acting only while focused lets Android's Google callback screen, stacked on top of sign-in,
 * close first and sign-in close after it, in whichever order the session arrives.
 */
export function useCloseWhenSignedIn() {
  const { user } = useAuth();
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/');
    }, [user]),
  );
}
