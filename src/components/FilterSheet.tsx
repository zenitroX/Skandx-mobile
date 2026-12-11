// Quick filter bottom sheet for Search (flag: filterSheet). Slides up with a spring; the price
// slider and type chips apply as you move them, so the list behind updates live.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { formatINRCompact } from '@/lib/format';
import { filtersFromRoute, TYPE_OPTIONS, type Filters } from '@/lib/searchFilters';
import { fonts } from '@/lib/typography';
import { useTheme } from '@/theme';
import { PriceSlider } from './PriceSlider';

export interface FilterSheetProps {
  visible: boolean;
  filters: Filters;
  /** Called on every change (the caller debounces the query if it needs to). */
  onChange(next: Filters): void;
  onClose(): void;
  /** Number of results for the current filters, if known. */
  total?: number | null;
  /** Opens the full filter screen (districts, banks). */
  onMore?(): void;
}

const HIDDEN_Y = 520;

export function FilterSheet({ visible, filters, onChange, onClose, total, onMore }: FilterSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(HIDDEN_Y);
  const scrim = useSharedValue(0);

  if (visible && !mounted) setMounted(true);
  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      y.value = withSpring(0, { damping: 22, stiffness: 190, mass: 0.9 });
      scrim.value = withTiming(1, { duration: 200 });
    } else {
      scrim.value = withTiming(0, { duration: 180 });
      y.value = withTiming(HIDDEN_Y, { duration: 230, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, mounted, y, scrim]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value * 0.6 }));

  if (!mounted) return null;
  const toggleType = (bucket: Filters['types'][number]) =>
    onChange({
      ...filters,
      types: filters.types.includes(bucket) ? filters.types.filter((t) => t !== bucket) : [...filters.types, bucket],
    });

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {/* A light scrim so the list stays visible and its live updates can be seen. */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close filters" />
      </Animated.View>
      <Animated.View
        style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 16 }, sheetStyle]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: colors.surfaceSunken }]} />
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Filters</Text>
          <Pressable onPress={() => onChange(filtersFromRoute())} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.textMuted }]}>Reset</Text>
          </Pressable>
        </View>

        <View style={styles.priceRow}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Reserve price</Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {filters.maxPrice != null ? `Up to ${formatINRCompact(filters.maxPrice)}` : 'Any'}
          </Text>
        </View>
        <PriceSlider value={filters.maxPrice} onChange={(maxPrice) => onChange({ ...filters, maxPrice })} />

        <Text style={[styles.label, styles.gap, { color: colors.textMuted }]}>Property type</Text>
        <View style={styles.chips}>
          {TYPE_OPTIONS.map((t) => {
            const on = filters.types.includes(t.bucket);
            return (
              <Pressable
                key={t.bucket}
                onPress={() => toggleType(t.bucket)}
                style={[styles.chip, { backgroundColor: on ? colors.accentSoft : colors.surfaceSunken }]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
              >
                <Text style={[styles.chipText, { color: on ? colors.accent : colors.textMuted }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {onMore ? (
          <Pressable onPress={onMore} hitSlop={8} style={styles.more} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.accent }]}>Districts and banks…</Text>
          </Pressable>
        ) : null}

        <Pressable style={[styles.done, { backgroundColor: colors.accent }]} onPress={onClose} accessibilityRole="button">
          <Text style={[styles.doneText, { color: colors.onAccent }]}>
            {total != null ? `Show ${total} ${total === 1 ? 'result' : 'results'}` : 'Done'}
          </Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontFamily: fonts.serif, fontSize: 22 },
  link: { fontSize: 14, fontFamily: fonts.sansMedium },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontSize: 13, fontFamily: fonts.sansMedium },
  value: { fontSize: 15, fontFamily: fonts.sansSemi },
  gap: { marginTop: 18, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center' },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium },
  more: { marginTop: 16 },
  done: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  doneText: { fontSize: 15, fontFamily: fonts.sansSemi },
});
