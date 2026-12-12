// Heart button. Like: the heart dips, springs past full size and fills with the accent colour,
// and a light haptic plays. Unlike: the fill fades gently back to the outline. All motion is driven from gesture worklets.
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useTapGesture, type TapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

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

export function LikeButton({ liked, onChange, size = 22, tone = 'onImage', blocks, style }: LikeButtonProps) {
  const { colors } = useTheme();
  const box = Math.max(44, size * 2);

  const likedSV = useSharedValue(liked);
  const scale = useSharedValue(1);
  const fill = useSharedValue(liked ? 1 : 0);

  // A change from outside (another screen, a failed save rolling back) updates without the spring.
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

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  darkDisc: { backgroundColor: 'rgba(11,17,30,0.32)' },
  whiteDisc: {
    backgroundColor: '#FFFFFF',
  },
});
