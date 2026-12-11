// Floating, frosted bottom tab bar. The glass shell sits on a real blur where expo-blur can do one
// (iOS, Android 12+) and on a near-solid surface elsewhere. The accent pill springs between tabs
// (TabIndicator), the active icon grows slightly, and each tap gives a light haptic.
import { Ionicons } from '@expo/vector-icons';
import { Canvas, Fill, LinearGradient, vec } from '@shopify/react-native-skia';
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CAN_BLUR } from '@/lib/blur';
import { flags } from '@/lib/flags';
import { lightTap } from '@/lib/haptics';
import { fonts } from '@/lib/typography';
import { useTheme, useThemeColorStyle, type ThemeColorMap } from '@/theme';
import { HomeIcon } from './HomeIcon';
import { TabIndicator } from './TabIndicator';

export const TAB_BAR_HEIGHT = 64;
const SIDE = 16;
const RADIUS = 28;
/** Gap between the bar and the bottom safe-area inset. */
const GAP = 12;
const PILL_W = 56;
const PILL_H = 34;
/**
 * Bottom padding a scrolling screen needs. The bar's top edge sits at inset + GAP + height,
 * so this value clears it by 4 px.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + insets.bottom + 16;
}

type IconName = keyof typeof Ionicons.glyphMap;
const ICONS: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  search: ['search', 'search-outline'],
  explore: ['compass', 'compass-outline'],
  profile: ['person', 'person-outline'],
};

const SHELL: ThemeColorMap = { backgroundColor: 'glass', shadowColor: 'shadow' };
const SOLID_SHELL: ThemeColorMap = { backgroundColor: 'surface', shadowColor: 'shadow' };

/** Turns a #RRGGBB theme colour into an rgba() string with the given opacity. */
function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { name, colors } = useTheme();
  const dark = name === 'dark';
  const shell = useThemeColorStyle(CAN_BLUR ? SHELL : SOLID_SHELL);
  const [width, setWidth] = useState(0);
  const tabWidth = state.routes.length ? width / state.routes.length : 0;
  // Edge: a hairline, white on light and a faint light line on dark. Built from tokens, since the theme has no border colour.
  const hairline = dark ? withAlpha(colors.text, 0.12) : withAlpha(colors.surface, 0.6);

  return (
    <Animated.View
      style={[
        styles.bar,
        { bottom: insets.bottom + GAP },
        shell,
        CAN_BLUR ? null : { backgroundColor: withAlpha(colors.surface, 0.92) },
      ]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {/* Clipped layers share the bar's rounded corners. The shadow sits on the outer view, which is not clipped. */}
      <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
        {CAN_BLUR && (
          <BlurView
            intensity={70}
            tint={dark ? 'dark' : 'light'}
            blurMethod="dimezisBlurViewSdk31Plus"
            style={StyleSheet.absoluteFill}
          />
        )}
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, 28)}
              colors={[withAlpha(colors.surface, dark ? 0.08 : 0.5), withAlpha(colors.surface, 0)]}
            />
          </Fill>
        </Canvas>
      </View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.hairline, { borderColor: hairline }]} />
      <TabIndicator index={state.index} tabWidth={tabWidth} width={PILL_W} height={PILL_H} top={8} />
      <View style={styles.row}>
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const label = typeof options.title === 'string' ? options.title : route.name;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (flags.tabMotion) lightTap();
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <TabButton
              key={route.key}
              label={label}
              icons={ICONS[route.name] ?? ['ellipse', 'ellipse-outline']}
              renderIcon={route.name === 'index' ? (c) => <HomeIcon size={22} color={c} /> : undefined}
              focused={focused}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

interface TabButtonProps {
  label: string;
  icons: [IconName, IconName];
  /** Custom icon for this tab; receives the tab's colour. Falls back to the Ionicons pair. */
  renderIcon?: (color: string) => ReactNode;
  focused: boolean;
  onPress(): void;
  onLongPress(): void;
}

/** One tab: icon that springs up a little when active, and its label. */
function TabButton({ label, icons, renderIcon, focused, onPress, onLongPress }: TabButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(focused ? 1.08 : 1);
  useEffect(() => {
    const to = focused ? 1.08 : 1;
    scale.value = flags.tabMotion ? withSpring(to, { damping: 14, stiffness: 260 }) : to;
  }, [focused, scale]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const color = focused ? colors.accent : colors.textMuted;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <Animated.View style={[styles.icon, iconStyle]}>
        {renderIcon ? renderIcon(color) : <Ionicons name={focused ? icons[0] : icons[1]} size={22} color={color} />}
      </Animated.View>
      <Text style={[styles.label, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: SIDE,
    right: SIDE,
    height: TAB_BAR_HEIGHT,
    borderRadius: RADIUS,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 24,
    shadowOpacity: 0.12,
    elevation: 8,
  },
  clip: { borderRadius: RADIUS, overflow: 'hidden' },
  hairline: { borderWidth: 1, borderRadius: RADIUS },
  row: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 8 },
  icon: { height: PILL_H, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontFamily: fonts.sansMedium, marginTop: -2 },
});
