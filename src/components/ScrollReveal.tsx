// Scroll motion (flag `scrollMotion`): a card springs up into place, with a small bounce, the
// first time it scrolls into view. Its position is measured on the UI thread on every scroll
// frame, so the check never waits on JavaScript and the scroll stays smooth.
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import Animated, {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { flags } from '@/lib/flags';

/** Under-damped (ratio about 0.6): overshoots a few pixels, then settles. */
const SPRING = { damping: 14, stiffness: 140, mass: 1 };
/** Reveal once the card's top is this far above the bottom of the screen (clears the tab bar). */
const BOTTOM_MARGIN = 60;

/** For the screen: the scroll offset to give each Reveal, and the handler for the scroll view. */
export function useRevealScroll() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  return { scrollY, onScroll };
}

export interface RevealProps {
  /** The scroll offset from useRevealScroll on the screen that holds this card. */
  scrollY: SharedValue<number>;
  children: ReactNode;
}

/** Wraps one card: hidden and lowered until it scrolls into view, then springs into place. */
export function Reveal({ scrollY, children }: RevealProps) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const ref = useAnimatedRef<Animated.View>();
  const skip = !flags.scrollMotion || reduced;
  const progress = useSharedValue(skip ? 1 : 0);
  const done = useSharedValue(skip);
  // Bumped on layout, so cards already on screen reveal before the first scroll.
  const laidOut = useSharedValue(0);
  const revealAt = height - BOTTOM_MARGIN;

  useAnimatedReaction(
    () => scrollY.value + laidOut.value,
    () => {
      // Before the first layout there is nothing to measure (and Reanimated warns about it).
      if (done.value || laidOut.value === 0) return;
      const m = measure(ref);
      if (m !== null && m.pageY < revealAt) {
        done.value = true;
        progress.value = withSpring(1, SPRING);
      }
    },
  );

  const style = useAnimatedStyle(() => ({
    // The spring overshoots past 1; clamp opacity, let the movement bounce.
    opacity: Math.min(progress.value * 1.4, 1),
    transform: [{ translateY: (1 - progress.value) * 36 }, { scale: 0.94 + 0.06 * progress.value }],
  }));

  return (
    <Animated.View ref={ref} style={style} onLayout={() => laidOut.set((n) => n + 1)}>
      {children}
    </Animated.View>
  );
}
