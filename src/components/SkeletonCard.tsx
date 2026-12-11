// Loading placeholder shaped like a ListingCard, with a soft highlight sweeping across it.
// Drawn with Skia; the sweep is a shared value, so it runs on the UI thread.
import { Canvas, Group, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing, cancelAnimation, useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { useTheme } from '@/theme';

export interface SkeletonCardProps {
  /** Photo height; matches ListingCard (180, or 130 when compact). */
  photoHeight?: number;
}

const BODY = 92;
const PAD = 14;

export function SkeletonCard({ photoHeight = 180 }: SkeletonCardProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const size = useSharedValue({ width: 0, height: 0 });
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (!flags.scrollMotion || reduced) return;
    sweep.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
    return () => cancelAnimation(sweep);
  }, [sweep, reduced]);

  // A diagonal band that travels from beyond the left edge to beyond the right edge.
  const start = useDerivedValue(() => {
    const w = size.value.width;
    const x = -w + sweep.value * w * 2;
    return vec(x, 0);
  });
  const end = useDerivedValue(() => {
    const w = size.value.width;
    const x = sweep.value * w * 2;
    return vec(x, size.value.height * 0.4);
  });
  const width = useDerivedValue(() => size.value.width);
  const titleW = useDerivedValue(() => size.value.width * 0.7);
  const metaW = useDerivedValue(() => size.value.width * 0.45);

  const base = colors.skeleton;
  const shine = colors.skeletonHighlight;
  const height = photoHeight + BODY;

  return (
    <View style={[styles.card, { height, backgroundColor: colors.surface }]} accessibilityLabel="Loading" accessible>
      <Canvas style={StyleSheet.absoluteFill} onSize={size}>
        <Group>
          <LinearGradient start={start} end={end} colors={[base, shine, base]} />
          <RoundedRect x={0} y={0} width={width} height={photoHeight} r={0} />
          <RoundedRect x={PAD} y={photoHeight + PAD} width={titleW} height={14} r={7} />
          <RoundedRect x={PAD} y={photoHeight + PAD + 24} width={metaW} height={11} r={5.5} />
          <RoundedRect x={PAD} y={photoHeight + PAD + 48} width={90} height={16} r={8} />
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, overflow: 'hidden', marginHorizontal: 16, marginVertical: 8 },
});
