// Floating, frosted bottom tab bar. The active pill springs between tabs (TabIndicator), the
// active icon grows slightly and takes the accent colour, and each tap gives a light haptic.
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { flags } from '@/lib/flags';
import { lightTap } from '@/lib/haptics';
import { fonts } from '@/lib/typography';
import { useTheme, useThemeColorStyle, type ThemeColorMap } from '@/theme';
import { TabIndicator } from './TabIndicator';

export const TAB_BAR_HEIGHT = 64;
const SIDE = 16;
const PILL_W = 56;
const PILL_H = 34;

/** Bottom padding a scrolling screen needs so its last item clears the floating bar. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(insets.bottom, 12) + 24;
}

type IconName = keyof typeof Ionicons.glyphMap;
const ICONS: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  search: ['search', 'search-outline'],
  explore: ['compass', 'compass-outline'],
  profile: ['person', 'person-outline'],
};

const GLASS: ThemeColorMap = { backgroundColor: 'glass', shadowColor: 'shadow' };

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { name } = useTheme();
  const glass = useThemeColorStyle(GLASS);
  const [width, setWidth] = useState(0);
  const tabWidth = state.routes.length ? width / state.routes.length : 0;

  return (
    <Animated.View
      style={[styles.bar, { bottom: Math.max(insets.bottom, 12) }, glass]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <BlurView intensity={60} tint={name === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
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
  focused: boolean;
  onPress(): void;
  onLongPress(): void;
}

/** One tab: icon that springs up a little when active, and its label. */
function TabButton({ label, icons, focused, onPress, onLongPress }: TabButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(focused ? 1.12 : 1);
  useEffect(() => {
    const to = focused ? 1.12 : 1;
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
        <Ionicons name={focused ? icons[0] : icons[1]} size={22} color={color} />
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
    borderRadius: 24,
    overflow: 'hidden',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  row: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 8 },
  icon: { height: PILL_H, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, fontFamily: fonts.sansMedium, marginTop: -2 },
});
