// Loading placeholder shaped like a ListingCard. Its blocks pulse softly (flag: scrollMotion);
// plain views and one opacity value on the UI thread, so it needs no drawing library.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { useTheme } from '@/theme';

export interface SkeletonCardProps {
  /** Photo height; matches ListingCard (180, or 130 when compact). */
  photoHeight?: number;
}

const BODY = 92;

export function SkeletonCard({ photoHeight = 180 }: SkeletonCardProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!flags.scrollMotion || reduced) return;
    pulse.set(withRepeat(withTiming(0.55, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  const block = { backgroundColor: colors.skeleton };

  return (
    <View
      style={[styles.card, { height: photoHeight + BODY, backgroundColor: colors.surface }]}
      accessibilityLabel="Loading"
      accessible
    >
      <Animated.View style={pulseStyle}>
        <View style={[block, { height: photoHeight }]} />
        <View style={[block, styles.line, { width: '70%', height: 14, marginTop: 14 }]} />
        <View style={[block, styles.line, { width: '45%', height: 11, marginTop: 10 }]} />
        <View style={[block, styles.line, { width: 90, height: 16, marginTop: 13 }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, overflow: 'hidden', marginHorizontal: 16, marginVertical: 8 },
  line: { marginLeft: 14, borderRadius: 999 },
});
