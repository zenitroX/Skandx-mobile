// Heart button. Like: the heart dips, springs past full size and fills with the accent colour,
// seven small dots burst outward and fade (Skia), and a light haptic plays. Unlike: no burst,
// the fill fades gently back to the outline. All motion is driven from gesture worklets.
import { Ionicons } from '@expo/vector-icons';
import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useTapGesture, type TapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { flags } from '@/lib/flags';
import { likeTap } from '@/lib/haptics';
import { BRAND_PRIMARY, palettes, useTheme } from '@/theme';

export interface LikeButtonProps {
  liked: boolean;
  /** Called with the new state after a tap. */
  onChange(next: boolean): void;
  /** Icon size; the touch target is at least 44 pt. */
  size?: number;
  /**
   * 'onImage': dark disc for contrast over photos (detail header). 'card': solid white disc with a
   * soft shadow, so the heart stands out on bright or busy card photos.
   */
  tone?: 'onImage' | 'card' | 'onSurface';
  /** A parent tap (e.g. the card) that must not fire when the heart is tapped. */
  blocks?: TapGesture;
  style?: StyleProp<ViewStyle>;
}

const DOTS = 7;
const BURST_MS = 480;

export function LikeButton({ liked, onChange, size = 22, tone = 'onImage', blocks, style }: LikeButtonProps) {
  const { colors } = useTheme();
  const box = Math.max(44, size * 2);
  const canvas = box * 2; // room for the burst around the heart

  const likedSV = useSharedValue(liked);
  const scale = useSharedValue(1);
  const fill = useSharedValue(liked ? 1 : 0);
  const burst = useSharedValue(0);

  // A change from outside (another screen, a failed save rolling back) updates without a burst.
  useEffect(() => {
    if (likedSV.get() !== liked) {
      likedSV.set(liked);
      fill.set(withTiming(liked ? 1 : 0, { duration: 200 }));
    }
  }, [liked, likedSV, fill]);

  const tap = useTapGesture({
    block: blocks,
    onBegin: () => {
      'worklet';
      scale.set(withTiming(0.86, { duration: 90 }));
    },
    onActivate: () => {
      'worklet';
      const next = !likedSV.get();
      likedSV.set(next);
      if (next) {
        scale.set(withSequence(withTiming(0.8, { duration: 70 }), withSpring(1, { damping: 7, stiffness: 320, mass: 0.6 })));
        fill.set(withTiming(1, { duration: 120 }));
        if (flags.likeBurst) {
          burst.set(0);
          burst.set(withTiming(1, { duration: BURST_MS }));
        }
        scheduleOnRN(likeTap);
      } else {
        scale.set(withSpring(1, { damping: 16, stiffness: 240 }));
        fill.set(withTiming(0, { duration: 260 }));
      }
      scheduleOnRN(onChange, next);
    },
    onFinalize: (e) => {
      'worklet';
      if (e.canceled) scale.set(withSpring(1, { damping: 16, stiffness: 240 }));
    },
  });

  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get() }));
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - fill.get() * 0.9 }));
  const onWhite = tone === 'card';
  // On the white disc the colours stay the light-theme ones in both themes, for contrast.
  const outlineColor = tone === 'onImage' ? '#FFFFFF' : onWhite ? palettes.light.text : colors.textMuted;
  const fillColor = onWhite ? BRAND_PRIMARY : colors.accent;
  const heart = (
    <Animated.View style={heartStyle}>
      <Animated.View style={outlineStyle}>
        <Ionicons name="heart-outline" size={size} color={outlineColor} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
        <Ionicons name="heart" size={size} color={fillColor} />
      </Animated.View>
    </Animated.View>
  );

  return (
    <GestureDetector gesture={tap}>
      <View
        style={[{ width: box, height: box }, styles.center, style]}
        accessibilityRole="button"
        accessibilityLabel={liked ? 'Remove from saved' : 'Save'}
        accessibilityState={{ selected: liked }}
        hitSlop={6}
      >
        {flags.likeBurst ? (
          <Canvas
            style={[styles.burst, { width: canvas, height: canvas, left: (box - canvas) / 2, top: (box - canvas) / 2 }]}
            pointerEvents="none"
          >
            {Array.from({ length: DOTS }, (_, i) => (
              <BurstDot key={i} index={i} progress={burst} center={canvas / 2} reach={size * 1.5} color={colors.accent} />
            ))}
          </Canvas>
        ) : null}
        {tone === 'onSurface' ? (
          heart
        ) : (
          // The disc wraps the heart: on Android a raised sibling would be drawn over it.
          <View
            style={[
              styles.center,
              onWhite ? styles.whiteDisc : styles.darkDisc,
              { width: size * 1.75, height: size * 1.75, borderRadius: size },
            ]}
          >
            {heart}
          </View>
        )}
      </View>
    </GestureDetector>
  );
}

interface BurstDotProps {
  index: number;
  progress: SharedValue<number>;
  center: number;
  reach: number;
  color: string;
}

/** One dot of the burst: travels outward along its angle while shrinking and fading. */
function BurstDot({ index, progress, center, reach, color }: BurstDotProps) {
  const angle = (index / DOTS) * Math.PI * 2 - Math.PI / 2;
  const cx = useDerivedValue(() => center + Math.cos(angle) * reach * (0.45 + 0.55 * progress.value));
  const cy = useDerivedValue(() => center + Math.sin(angle) * reach * (0.45 + 0.55 * progress.value));
  const r = useDerivedValue(() => (progress.value > 0 && progress.value < 1 ? 2.6 * (1 - progress.value * 0.7) : 0));
  const opacity = useDerivedValue(() => (progress.value >= 1 ? 0 : 1 - progress.value));
  return (
    <Group opacity={opacity}>
      <Circle cx={cx} cy={cy} r={r} color={color} />
    </Group>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  burst: { position: 'absolute' },
  darkDisc: { backgroundColor: 'rgba(11,17,30,0.32)' },
  whiteDisc: {
    backgroundColor: '#FFFFFF',
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
