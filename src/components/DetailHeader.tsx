// Listing detail header. Transparent over the photo; once the page has scrolled about 200 px it
// fades into a blurred glass bar that shows the property title. The close button and the
// right-hand actions (share, like) stay in place in both states.
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CAN_BLUR } from '@/lib/blur';
import { fonts } from '@/lib/typography';
import { ThemedText, useTheme, useThemeColorStyle, type ThemeColorMap } from '@/theme';

/** Scroll offsets (px) where the header starts to turn solid, and where it is fully solid. */
const FADE_FROM = 150;
const SOLID_AT = 200;
const BAR_HEIGHT = 52;
const GLASS: ThemeColorMap = { backgroundColor: 'glass' };
// Without blur (Android below 12) the bar is an opaque surface, so the list does not show through.
const SOLID: ThemeColorMap = { backgroundColor: 'surface' };

export interface DetailHeaderProps {
  /** Vertical scroll offset of the page, in px. */
  scrollY: SharedValue<number>;
  title: string;
  onClose(): void;
  /** Right-hand actions, e.g. share and like. */
  right?: ReactNode;
}

export function DetailHeader({ scrollY, title, onClose, right }: DetailHeaderProps) {
  const insets = useSafeAreaInsets();
  const { name } = useTheme();
  const shell = useThemeColorStyle(CAN_BLUR ? GLASS : SOLID);

  // Both layers fade with the same scroll-driven value, computed on the UI thread.
  const frost = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [FADE_FROM, SOLID_AT], [0, 1], Extrapolation.CLAMP),
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [FADE_FROM, SOLID_AT], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={[styles.header, { height: insets.top + BAR_HEIGHT }]} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, frost]} pointerEvents="none">
        {CAN_BLUR ? (
          <BlurView intensity={40} tint={name === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
        <Animated.View style={[StyleSheet.absoluteFill, shell]} />
      </Animated.View>
      <View style={[styles.row, { marginTop: insets.top + 4 }]} pointerEvents="box-none">
        <Pressable onPress={onClose} style={styles.disc} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="chevron-down" size={22} color="#FFFFFF" />
        </Pressable>
        <Animated.View style={[styles.titleWrap, titleStyle]} pointerEvents="none">
          <ThemedText style={styles.title} numberOfLines={1}>
            {title}
          </ThemedText>
        </Animated.View>
        <View style={styles.right}>{right}</View>
      </View>
    </View>
  );
}

/** Dark translucent circle that keeps white header icons readable over photo and solid glass alike. */
export const HEADER_DISC = {
  width: 44,
  height: 44,
  borderRadius: 22,
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(11,17,30,0.38)',
} as const;

const styles = StyleSheet.create({
  header: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 10 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 44 },
  disc: HEADER_DISC,
  titleWrap: { flex: 1, marginHorizontal: 10, alignItems: 'center' },
  title: { fontSize: 15, fontFamily: fonts.sansSemi },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
