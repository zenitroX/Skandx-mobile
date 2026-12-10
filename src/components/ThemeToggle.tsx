// Sun/moon button that switches between light and dark (flag: themeToggle). The icon turns half a
// revolution while the sun and moon crossfade; the colours themselves crossfade in ThemeProvider.
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { lightTap } from '@/lib/haptics';
import { THEME_CROSSFADE_MS, useTheme } from '@/theme';

export interface ThemeToggleProps {
  style?: StyleProp<ViewStyle>;
}

export function ThemeToggle({ style }: ThemeToggleProps) {
  const { name, toggle, colors } = useTheme();
  const turn = useSharedValue(name === 'dark' ? 1 : 0);

  useEffect(() => {
    turn.value = withTiming(name === 'dark' ? 1 : 0, {
      duration: THEME_CROSSFADE_MS + 100,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [name, turn]);

  const sun = useAnimatedStyle(() => ({
    opacity: 1 - turn.value,
    transform: [{ rotate: `${turn.value * 180}deg` }, { scale: 1 - 0.3 * turn.value }],
  }));
  const moon = useAnimatedStyle(() => ({
    opacity: turn.value,
    transform: [{ rotate: `${(turn.value - 1) * 180}deg` }, { scale: 0.7 + 0.3 * turn.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        lightTap();
        toggle();
      }}
      style={[styles.btn, { backgroundColor: colors.surface }, style]}
      accessibilityRole="switch"
      accessibilityState={{ checked: name === 'dark' }}
      accessibilityLabel="Dark mode"
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, sun]}>
        <Ionicons name="sunny-outline" size={20} color={colors.accent} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, moon]}>
        <Ionicons name="moon-outline" size={19} color={colors.accent} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: 20 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
