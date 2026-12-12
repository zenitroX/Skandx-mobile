// "Up to ₹X" slider on a log scale (₹1 L to ₹10 Cr). The thumb follows the finger on the UI
// thread; the JS side only hears about it when the rounded price actually changes.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useTapGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { positionToPrice, priceToPosition, PRICE_MAX } from '@/lib/priceScale';
import { useTheme } from '@/theme';

export interface PriceSliderProps {
  /** Current maximum in rupees; undefined means no limit (thumb at the far end). */
  value?: number;
  /** Called while dragging, each time the rounded price changes. */
  onChange(price: number | undefined): void;
}

const THUMB = 26;

export function PriceSlider({ value, onChange }: PriceSliderProps) {
  const { colors } = useTheme();
  const width = useSharedValue(0);
  const pos = useSharedValue(value == null ? 1 : priceToPosition(value));
  const start = useSharedValue(0);
  const last = useSharedValue(value ?? PRICE_MAX);
  const active = useSharedValue(0);

  useEffect(() => {
    // Keep the thumb in sync when the value is reset from outside.
    if (active.get() === 0) pos.set(withSpring(value == null ? 1 : priceToPosition(value), { damping: 20 }));
  }, [value, pos, active]);

  const emit = (p: number) => {
    'worklet';
    const price = positionToPrice(p);
    if (price !== last.get()) {
      last.set(price);
      scheduleOnRN(onChange, p >= 0.999 ? undefined : price);
    }
  };

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      start.set(pos.get());
      active.set(withSpring(1));
    },
    onUpdate: (e) => {
      'worklet';
      if (width.get() <= 0) return;
      const p = Math.min(1, Math.max(0, start.get() + e.translationX / width.get()));
      pos.set(p);
      emit(p);
    },
    onFinalize: () => {
      'worklet';
      active.set(withSpring(0));
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      if (width.get() <= 0) return;
      const p = Math.min(1, Math.max(0, (e.x - THUMB / 2) / width.get()));
      pos.set(withSpring(p, { damping: 18, stiffness: 220 }));
      emit(p);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const fill = useAnimatedStyle(() => ({ width: pos.get() * width.get() + THUMB / 2 }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: pos.get() * width.get() }, { scale: 1 + 0.15 * active.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.hit}
        onLayout={(e) => {
          width.set(e.nativeEvent.layout.width - THUMB);
        }}
        accessibilityRole="adjustable"
        accessibilityLabel="Maximum price"
      >
        <View style={[styles.track, { backgroundColor: colors.surfaceSunken }]}>
          <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fill]} />
        </View>
        <Animated.View style={[styles.thumb, { backgroundColor: colors.surface, borderColor: colors.accent }, thumb]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hit: { height: 44, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, marginHorizontal: THUMB / 2 - 3, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 3 },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
});
