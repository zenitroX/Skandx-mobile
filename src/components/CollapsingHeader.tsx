// Home header. As the list scrolls it shrinks, the subtitle fades, and a frosted blur fades in
// behind it; pulling past the top (iOS) lifts the wordmark slightly. Driven by a scroll offset
// shared value. The wordmark is the landing spot for the intro's logo transition.
import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { flags } from '@/lib/flags';
import { LOGO_TAG, softSpring } from '@/lib/sharedTransition';
import { fonts } from '@/lib/typography';
import { ThemedText, useTheme, useThemeColorStyle, type ThemeColorMap } from '@/theme';
import { SkandxLogo } from './SkandxLogo';

/** Expanded and collapsed heights below the status bar. */
export const HEADER_MAX = 92;
export const HEADER_MIN = 56;
const RANGE = HEADER_MAX - HEADER_MIN;

export interface CollapsingHeaderProps {
  scrollY: SharedValue<number>;
  subtitle?: string;
  /** Element on the right of the wordmark (e.g. a profile button). */
  right?: ReactNode;
}

const GLASS: ThemeColorMap = { backgroundColor: 'glass' };

export function CollapsingHeader({ scrollY, subtitle, right }: CollapsingHeaderProps) {
  const insets = useSafeAreaInsets();
  const { name } = useTheme();
  const glass = useThemeColorStyle(GLASS);
  const motion = flags.scrollMotion;

  // 0 = expanded, 1 = collapsed.
  const container = useAnimatedStyle(() => {
    const p = motion ? interpolate(scrollY.value, [0, RANGE], [0, 1], Extrapolation.CLAMP) : 0;
    return { transform: [{ translateY: -RANGE * p }] };
  });
  const row = useAnimatedStyle(() => {
    const p = motion ? interpolate(scrollY.value, [0, RANGE], [0, 1], Extrapolation.CLAMP) : 0;
    const pull = motion ? interpolate(scrollY.value, [-120, 0], [1, 0], Extrapolation.CLAMP) : 0;
    return {
      // Rides down with the collapse so it ends centred in the short bar; grows a touch on pull.
      transform: [{ translateY: RANGE * p * 0.55 + pull * 10 }, { scale: 1 - 0.1 * p + 0.06 * pull }],
    };
  });
  const sub = useAnimatedStyle(() => ({
    opacity: motion ? interpolate(scrollY.value, [0, RANGE * 0.6], [1, 0], Extrapolation.CLAMP) : 1,
  }));
  const frost = useAnimatedStyle(() => ({
    opacity: motion ? interpolate(scrollY.value, [RANGE * 0.3, RANGE * 1.4], [0, 1], Extrapolation.CLAMP) : 1,
  }));

  return (
    <Animated.View style={[styles.header, { height: insets.top + HEADER_MAX }, container]} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, frost]} pointerEvents="none">
        <BlurView intensity={40} tint={name === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, glass]} />
      </Animated.View>
      <Animated.View style={[styles.row, { marginTop: insets.top + 12 }, row]}>
        <View style={styles.brand}>
          <SkandxLogo
            size={26}
            sharedTransitionTag={flags.intro ? LOGO_TAG : undefined}
            sharedTransitionStyle={softSpring}
            glow
          />
          {subtitle ? (
            <Animated.View style={sub}>
              <ThemedText style={styles.subtitle} tone="textMuted" numberOfLines={1}>
                {subtitle}
              </ThemedText>
            </Animated.View>
          ) : null}
        </View>
        {right}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden', zIndex: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  brand: { flexShrink: 1 },
  subtitle: { fontSize: 12, fontFamily: fonts.sans, marginTop: 1 },
});
