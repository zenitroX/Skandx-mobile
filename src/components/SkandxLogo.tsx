// The SKANDX wordmark: "SKAND" in the accent colour and an amber "X". Used in the home header.
import { useEffect } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
  cancelAnimation, type AnimatedStyle,
} from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { fonts } from '@/lib/typography';
import { useTheme } from '@/theme';

export interface SkandxLogoProps {
  /** Font size of the wordmark. The header uses 26. */
  size?: number;
  /** Soft glow on the X now and then (also needs the logoGlow flag). */
  glow?: boolean;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
}

export function SkandxLogo({ size = 26, glow = false, style }: SkandxLogoProps) {
  const { colors } = useTheme();
  const textStyle = { fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.15, letterSpacing: -0.5 };

  return (
    <Animated.View style={[styles.row, style]} accessibilityRole="header" accessibilityLabel="SKANDX">
      <Text style={[textStyle, { color: colors.accent }]} accessible={false}>
        SKAND
      </Text>
      <View>
        {glow && flags.logoGlow ? <XGlow size={size} color={colors.brandAmber} textStyle={textStyle} /> : null}
        <Text style={[textStyle, { color: colors.brandAmber }]} accessible={false}>
          X
        </Text>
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
