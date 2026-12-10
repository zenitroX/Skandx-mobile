// The SKANDX wordmark: "SKAND" in the accent colour and an amber "X". Used in the home header and,
// with animated parts, by the intro. The outer view can carry a shared transition tag so the
// intro's logo flies into the header.
import { useEffect } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
  cancelAnimation, type AnimatedStyle, type SharedTransition,
} from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { fonts } from '@/lib/typography';
import { palettes, useTheme } from '@/theme';

export interface SkandxLogoProps {
  /** Font size of the wordmark. The header uses 26. */
  size?: number;
  /** 'theme' follows light/dark; 'intro' always uses the dark palette (the intro is dark). */
  palette?: 'theme' | 'intro';
  /** Shared transition tag for the whole wordmark. */
  sharedTransitionTag?: string;
  sharedTransitionStyle?: SharedTransition;
  /** Animated style for the "SKAND" letters (the intro reveals them). */
  lettersStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** Animated style for the flat "X" (the intro fades it in after the 3D X). */
  xStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** Soft glow on the X now and then (also needs the logoGlow flag). */
  glow?: boolean;
  /** Called with the X slot's layout (relative to the wordmark), to place the intro's 3D X on it. */
  onXLayout?: (e: LayoutChangeEvent) => void;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
}

export function SkandxLogo({
  size = 26,
  palette = 'theme',
  sharedTransitionTag,
  sharedTransitionStyle,
  lettersStyle,
  xStyle,
  glow = false,
  onXLayout,
  style,
}: SkandxLogoProps) {
  const theme = useTheme();
  const colors = palette === 'intro' ? palettes.dark : theme.colors;
  const textStyle = { fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.15, letterSpacing: -0.5 };

  return (
    <Animated.View
      // An explicit identity transform gives the shared transition matching keys on both ends.
      style={[styles.row, { transform: [{ scale: 1 }] }, style]}
      sharedTransitionTag={sharedTransitionTag}
      sharedTransitionStyle={sharedTransitionTag ? sharedTransitionStyle : undefined}
      accessibilityRole="header"
      accessibilityLabel="SKANDX"
    >
      <Animated.View style={lettersStyle}>
        <Text style={[textStyle, { color: colors.accent }]} accessible={false}>
          SKAND
        </Text>
      </Animated.View>
      <View onLayout={onXLayout}>
        {glow && flags.logoGlow ? <XGlow size={size} color={colors.brandAmber} textStyle={textStyle} /> : null}
        <Animated.View style={xStyle}>
          <Text style={[textStyle, { color: colors.brandAmber }]} accessible={false}>
            X
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** A soft amber halo behind the X that breathes once every ~8 s, then rests. */
function XGlow({ size, color, textStyle }: { size: number; color: string; textStyle: object }) {
  const reduced = useReducedMotion();
  const o = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    o.value = withDelay(
      2500,
      withRepeat(
        withSequence(withTiming(0.85, { duration: 900 }), withTiming(0, { duration: 1300 }), withTiming(0, { duration: 6000 })),
        -1,
      ),
    );
    return () => cancelAnimation(o);
  }, [o, reduced]);
  const s = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, s]} pointerEvents="none">
      <Text
        style={[
          textStyle,
          { color, textShadowColor: color, textShadowRadius: size * 0.45, textShadowOffset: { width: 0, height: 0 } },
        ]}
        accessible={false}
      >
        X
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
});
