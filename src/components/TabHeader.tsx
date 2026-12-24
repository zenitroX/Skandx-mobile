// The top of the Home, Listings and Saved tabs: the title on the left and the profile button on
// the right (TabHeader). Home and Listings pin it over their list and add a search bar that folds
// into an icon beside the profile button as you scroll (FoldingHeader). HEADER holds the sizes.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Pressable, StyleSheet, Text, View, useWindowDimensions,
  type LayoutChangeEvent, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Ionicons';
import { fonts } from '@/lib/typography';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export const HEADER = {
  top: 8, // below the status bar
  side: 16,
  row: 42, // title row and profile button
  gap: 16, // title row to what follows
  search: 46, // search bar and filter button
  radius: 14,
  chipsTop: 14,
  chip: 38,
} as const;

/** Scroll distance over which the search bar folds into an icon beside the profile button. */
const COLLAPSE = HEADER.gap + HEADER.search;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TitleProps {
  title: ReactNode;
  titleStyle?: StyleProp<TextStyle>;
  /** Small text beside the title, such as a result count. */
  aside?: ReactNode;
}

export function TabHeader({ title, titleStyle, aside, style, onLayout }: TitleProps & {
  style?: StyleProp<ViewStyle>;
  onLayout?(e: LayoutChangeEvent): void;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={[styles.row, style]} onLayout={onLayout}>
      <View style={styles.titleGroup}>
        <Text style={[styles.title, titleStyle]} numberOfLines={1} accessibilityRole="header">{title}</Text>
        {aside}
      </View>
      <Pressable
        style={styles.profile}
        onPress={() => router.push('/(tabs)/profile')}
        accessibilityRole="button"
        accessibilityLabel="Profile"
      >
        <Ionicons name="person-outline" size={20} color={colors.primary} />
      </Pressable>
    </View>
  );
}

/** Where a FoldingHeader sits. The list under it starts at `expanded`. */
export function useFoldingHeader() {
  const insets = useSafeAreaInsets();
  const [barH, setBarH] = useState<number>(HEADER.row); // title row height, measured on layout
  const top = insets.top + HEADER.top;
  return { top, barH, setBarH, expanded: top + barH + COLLAPSE };
}

export function FoldingHeader({ layout, scrollY, onSearchPress, onFilterPress, badge, children, ...title }: TitleProps & {
  layout: ReturnType<typeof useFoldingHeader>;
  /** The list's scroll offset. */
  scrollY: SharedValue<number>;
  /** A tap on the search bar, or on the icon it folds into. */
  onSearchPress(): void;
  onFilterPress(): void;
  /** Drawn on the filter button, such as the number of filters on. */
  badge?: ReactNode;
  /** What the open search bar holds after its icon: a placeholder or a text input. */
  children: ReactNode;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { width } = useWindowDimensions();
  const { top, barH, setBarH, expanded } = layout;
  const fullW = width - 2 * HEADER.side - HEADER.search - 10;

  const headerStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, COLLAPSE], [expanded, top + barH + 8], Extrapolation.CLAMP),
  }));
  // The search bar shrinks to a circle and slides up beside the profile button.
  const searchStyle = useAnimatedStyle(() => {
    const p = interpolate(scrollY.value, [0, COLLAPSE], [0, 1], Extrapolation.CLAMP);
    return {
      top: interpolate(p, [0, 1], [top + barH + HEADER.gap, top + (barH - HEADER.row) / 2]),
      right: interpolate(p, [0, 1], [HEADER.side + HEADER.search + 10, HEADER.side + HEADER.row + 10]),
      width: interpolate(p, [0, 1], [fullW, HEADER.row]),
      height: interpolate(p, [0, 1], [HEADER.search, HEADER.row]),
      borderRadius: interpolate(p, [0, 1], [HEADER.radius, HEADER.row / 2]),
      paddingHorizontal: interpolate(p, [0, 1], [14, (HEADER.row - 18) / 2]),
    };
  });
  // What the bar holds and the filter button go first, before the bar is too narrow for them.
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, COLLAPSE * 0.4], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    // Drawn over the list. It also covers the status bar.
    <Animated.View style={[styles.header, { paddingTop: top }, headerStyle]}>
      <TabHeader {...title} style={styles.topBar} onLayout={(e) => setBarH(e.nativeEvent.layout.height)} />
      {/* Not one accessibility element, so a screen reader can reach a text input inside it. */}
      <AnimatedPressable style={[styles.search, searchStyle]} onPress={onSearchPress} accessible={false}>
        <Pressable onPress={onSearchPress} hitSlop={12} accessibilityRole="button" accessibilityLabel="Search">
          <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
        </Pressable>
        <Animated.View style={[styles.searchBody, fadeStyle]}>{children}</Animated.View>
      </AnimatedPressable>
      <AnimatedPressable
        style={[styles.filterBtn, { top: top + barH + HEADER.gap }, fadeStyle]}
        onPress={onFilterPress}
        accessibilityRole="button"
        accessibilityLabel="Filters"
      >
        <Ionicons name="options-outline" size={20} color={colors.primary} />
        {badge}
      </AnimatedPressable>
    </Animated.View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  row: { minHeight: HEADER.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  titleGroup: { flexShrink: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  title: { flexShrink: 1, fontFamily: fonts.serif, fontSize: 28, letterSpacing: -0.5, color: colors.textPrimary },
  profile: {
    width: HEADER.row,
    height: HEADER.row,
    borderRadius: HEADER.row / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  header: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', backgroundColor: colors.background },
  topBar: { paddingHorizontal: HEADER.side },
  // Position and size of the search bar are animated (searchStyle); these are the fixed parts.
  search: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  // Never zero wide: Android cannot focus a text input with no width, even a folded one.
  searchBody: { flex: 1, minWidth: 1, flexDirection: 'row', alignItems: 'center' },
  filterBtn: {
    position: 'absolute',
    right: HEADER.side,
    width: HEADER.search,
    height: HEADER.search,
    borderRadius: HEADER.radius,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
