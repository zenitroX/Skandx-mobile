// Shared element transition helpers (Reanimated 4.7, behind the static flag
// ENABLE_SHARED_ELEMENT_TRANSITIONS in package.json, so they need a development build).
//
// A transition runs when one screen's boundary turns inactive and another's turns active while
// both hold a view with the same sharedTransitionTag. Expo Router: wrap each leaf screen (not a
// layout) in a boundary that is active while the screen is focused.
import { useIsFocused } from 'expo-router';
import type { ComponentType } from 'react';
import { SharedTransition, SharedTransitionBoundary } from 'react-native-reanimated';

import { flags, type FlagName } from './flags';

/** Tag for the SKANDX wordmark: intro centre -> home header. */
export const LOGO_TAG = 'skandx-logo';

/**
 * Tag for a listing photo. Scoped by screen so switching tabs never pairs the same listing's
 * photo on two tabs (tab switches also flip boundaries).
 */
export function photoTag(scope: string, listingId: string): string {
  return `photo:${scope}:${listingId}`;
}

/** Soft spring used by both the photo and the logo transitions. */
export const softSpring = SharedTransition.springify(450).dampingRatio(0.86);

/**
 * Wraps a screen in a SharedTransitionBoundary that is active while the screen is focused.
 * With every given flag off it returns the screen unchanged.
 */
export function withSharedBoundary<P extends object>(
  Screen: ComponentType<P>,
  flag: FlagName | FlagName[],
): ComponentType<P> {
  const needed = (Array.isArray(flag) ? flag : [flag]).some((f) => flags[f]);
  if (!needed) return Screen;
  function Bounded(props: P) {
    const focused = useIsFocused();
    return (
      <SharedTransitionBoundary isActive={focused}>
        <Screen {...props} />
      </SharedTransitionBoundary>
    );
  }
  Bounded.displayName = `withSharedBoundary(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return Bounded;
}
