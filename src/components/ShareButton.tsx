// Share icon for the detail screen (flag: share). On tap the arrow tilts slightly upward and
// springs back, and the ShareSheet rises from the bottom.
import { Ionicons } from './Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Listing } from '@/lib/listing';
import { lightTap } from '@/lib/haptics';
import { ShareSheet } from './ShareSheet';

export interface ShareButtonProps {
  listing: Listing;
  /** Icon colour; white suits the photo overlay. */
  color?: string;
}

export function ShareButton({ listing, color = '#FFFFFF' }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const tilt = useSharedValue(0);

  const tap = useTapGesture({
    onActivate: () => {
      'worklet';
      tilt.value = withSequence(withTiming(1, { duration: 120 }), withSpring(0, { damping: 9, stiffness: 180 }));
      scheduleOnRN(lightTap);
      scheduleOnRN(setOpen, true);
    },
  });

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 * tilt.value }, { rotate: `${-14 * tilt.value}deg` }],
  }));

  return (
    <>
      <GestureDetector gesture={tap}>
        <View style={styles.btn} accessibilityRole="button" accessibilityLabel="Share">
          <Animated.View style={iconStyle}>
            <Ionicons name="share-outline" size={21} color={color} keepColor />
          </Animated.View>
        </View>
      </GestureDetector>
      <ShareSheet listing={listing} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
