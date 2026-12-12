// Bottom sheet for sharing a listing (flag: share). It rises with a soft spring over a fading
// scrim and shows a small preview card of the property; "Share" hands off to the system share
// sheet. Tapping the scrim or Cancel sinks it back down.
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { config } from '@/lib/config';
import { formatINRCompact } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import { useTheme } from '@/theme';
import { PHOTO_BLURHASH } from './photoPlaceholder';

export interface ShareSheetProps {
  listing: Listing;
  visible: boolean;
  onClose(): void;
}

const HIDDEN_Y = 420;

/** Public web link for a listing, when a web origin is configured. */
export function listingShareUrl(listing: Listing): string | null {
  return config.webUrl ? `${config.webUrl}/properties/${listing.routeKey}` : null;
}

export function ShareSheet({ listing, visible, onClose }: ShareSheetProps) {
  const { colors, name } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(HIDDEN_Y);
  const scrim = useSharedValue(0);

  // Mount, then spring up. On close, sink first and unmount when the animation ends.
  if (visible && !mounted) setMounted(true);
  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      y.value = withSpring(0, { damping: 20, stiffness: 180, mass: 0.9 });
      scrim.value = withTiming(1, { duration: 220 });
    } else {
      scrim.value = withTiming(0, { duration: 200 });
      y.value = withTiming(HIDDEN_Y, { duration: 240, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, mounted, y, scrim]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));

  const share = async () => {
    const url = listingShareUrl(listing);
    const price = formatINRCompact(listing.reservePrice);
    try {
      await Share.share({ title: listing.title, message: [`${listing.title} · ${price}`, url].filter(Boolean).join('\n') });
    } finally {
      onClose();
    }
  };

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close share sheet" />
      </Animated.View>
      <Animated.View
        style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 16 }, sheetStyle]}
        accessibilityViewIsModal
      >
        <View style={[styles.handle, { backgroundColor: colors.surfaceSunken }]} />
        <Text style={[styles.heading, { color: colors.text }]}>Share this property</Text>

        <View style={[styles.preview, { backgroundColor: colors.background }]}>
          {listing.hasRealImages ? (
            <Image
              source={{ uri: listing.images[0] }}
              style={styles.thumb}
              contentFit="cover"
              placeholder={{ blurhash: PHOTO_BLURHASH[name] }}
              cachePolicy="memory-disk"
            />
          ) : (
            <View style={[styles.thumb, { backgroundColor: colors.surfaceSunken }]} />
          )}
          <View style={styles.previewBody}>
            <Text style={[styles.previewTitle, { color: colors.text }]} numberOfLines={2}>
              {listing.title}
            </Text>
            <Text style={[styles.previewMeta, { color: colors.textMuted }]} numberOfLines={1}>
              {listing.locationLine || listing.bankName || ''}
            </Text>
            <Text style={[styles.previewPrice, { color: colors.text }]}>{formatINRCompact(listing.reservePrice)}</Text>
          </View>
        </View>

        <Pressable style={[styles.primary, { backgroundColor: colors.accent }]} onPress={share} accessibilityRole="button">
          <Text style={[styles.primaryText, { color: colors.onAccent }]}>Share…</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onClose} accessibilityRole="button">
          <Text style={[styles.secondaryText, { color: colors.textMuted }]}>Cancel</Text>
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
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 14 },
  heading: { fontFamily: fonts.serif, fontSize: 20, marginBottom: 14 },
  preview: { flexDirection: 'row', gap: 12, padding: 10, borderRadius: 18, marginBottom: 18 },
  thumb: { width: 84, height: 84, borderRadius: 12 },
  previewBody: { flex: 1, justifyContent: 'center' },
  previewTitle: { fontSize: 14, fontFamily: fonts.sansSemi },
  previewMeta: { fontSize: 12, fontFamily: fonts.sans, marginTop: 3 },
  previewPrice: { fontSize: 16, fontFamily: fonts.sansBold, marginTop: 6 },
  primary: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 15, fontFamily: fonts.sansSemi },
  secondary: { height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontSize: 15, fontFamily: fonts.sansMedium },
});
