// The pill behind the active tab. It springs from one tab to the next on the UI thread.
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { useThemeColorStyle, type ThemeColorMap } from '@/theme';

export interface TabIndicatorProps {
  /** Active tab index. */
  index: number;
  /** Width of one tab slot, in points. */
  tabWidth: number;
  /** Width and height of the pill, and its distance from the top of the bar. */
  width: number;
  height: number;
  top: number;
}

const PILL_COLORS: ThemeColorMap = { backgroundColor: 'accentSoft' };

export function TabIndicator({ index, tabWidth, width, height, top }: TabIndicatorProps) {
  const x = useSharedValue(index * tabWidth);
  const pill = useThemeColorStyle(PILL_COLORS);

  useEffect(() => {
    const to = index * tabWidth;
    x.value = flags.tabMotion ? withSpring(to, { damping: 18, stiffness: 220, mass: 0.7 }) : to;
  }, [index, tabWidth, x]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  if (tabWidth <= 0) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pill,
        { width, height, borderRadius: height / 2, left: (tabWidth - width) / 2, top },
        pill,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute' },
});
