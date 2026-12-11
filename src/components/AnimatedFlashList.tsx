// FlashList wrapped as a Reanimated component, so a useAnimatedScrollHandler worklet can read the
// scroll offset on the UI thread (for the collapsing header and the iOS pull-down bounce).
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import Animated, { type ScrollHandlerProcessed } from 'react-native-reanimated';

export type AnimatedFlashListProps<T> = Omit<FlashListProps<T>, 'onScroll'> & {
  /** A handler from useAnimatedScrollHandler. */
  onScroll?: ScrollHandlerProcessed<Record<string, unknown>>;
};

export const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as <T>(
  props: AnimatedFlashListProps<T>,
) => ReactElement;
