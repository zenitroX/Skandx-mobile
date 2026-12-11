// A listing in a list. Pressing it tilts it toward the finger with perspective, presses it down
// (scale) and springs back; the first time a card appears it fades in and
// rises a little. Its photo carries a shared transition tag so it grows into the detail gallery.
// All motion runs in gesture worklets / animated styles on the UI thread.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo, useEffect } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { flags } from '@/lib/flags';
import { countdownLabel, countdownTone, formatINRCompact, titleCase, type CountdownTone } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { photoTag, softSpring } from '@/lib/sharedTransition';
import type { TypeBucket } from '@/lib/types';
import { fonts } from '@/lib/typography';
import { ThemedText, useTheme, useThemeColorStyle, type ColorToken, type ThemeColorMap } from '@/theme';
import { LikeButton } from './LikeButton';
import { PHOTO_BLURHASH } from './photoPlaceholder';

export interface ListingCardProps {
  listing: Listing;
  /** Screen scope for the shared photo tag (e.g. 'home', 'search'); see photoTag(). */
  scope: string;
  onPress(listing: Listing, tag: string): void;
  liked: boolean;
  onLikeChange(listing: Listing, next: boolean): void;
  /** Shorter photo, for dense lists. */
  compact?: boolean;
  /** Position in the list; staggers the very first entrance slightly. */
  index?: number;
}

// Cards that already played their entrance (per screen), so scrolling back up does not replay it.
const entered = new Set<string>();

const CARD_COLORS: ThemeColorMap = { backgroundColor: 'surface' };
const TILT_DEG = 5;

/** Matches the Explore type tiles. */
const TYPE_ICONS: Record<TypeBucket, keyof typeof Ionicons.glyphMap> = {
  residential: 'home-outline',
  commercial: 'business-outline',
  land: 'leaf-outline',
  industrial: 'construct-outline',
};

const COUNTDOWN_PILL: Record<CountdownTone, { bg: ColorToken; fg: ColorToken }> = {
  urgent: { bg: 'warningSoft', fg: 'warningText' },
  upcoming: { bg: 'accentSoft', fg: 'accent' },
  ended: { bg: 'surfaceSunken', fg: 'textFaint' },
};

function ListingCardBase({ listing, scope, onPress, liked, onLikeChange, compact = false, index = 0 }: ListingCardProps) {
  const { colors, name } = useTheme();
  const reduced = useReducedMotion();
  const surface = useThemeColorStyle(CARD_COLORS);
  const tag = photoTag(scope, listing.id);
  // No real photos: a shorter placeholder, so cards without pictures take less room.
  const photoHeight = listing.hasRealImages ? (compact ? 130 : 180) : compact ? 96 : 120;

  // Press depth and tilt.
  const pressed = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const width = useSharedValue(1);
  const height = useSharedValue(1);

  // Entrance: runs when a (possibly recycled) cell shows a listing for the first time.
  const enterKey = `${scope}:${listing.id}`;
  const appear = useSharedValue(entered.has(enterKey) || !flags.scrollMotion || reduced ? 1 : 0);
  useEffect(() => {
    if (entered.has(enterKey) || !flags.scrollMotion || reduced) {
      appear.value = 1;
      return;
    }
    entered.add(enterKey);
    appear.value = 0;
    appear.value = withDelay(Math.min(index, 4) * 60, withTiming(1, { duration: 420 }));
  }, [enterKey, index, appear, reduced]);

  const open = () => onPress(listing, tag);

  const tap = useTapGesture({
    maxDistance: 12,
    onBegin: (e) => {
      'worklet';
      if (!flags.scrollMotion) return;
      // Tilt toward the finger: top/bottom rotates X, left/right rotates Y.
      tiltX.value = -((e.y / height.value) - 0.5) * 2 * TILT_DEG;
      tiltY.value = ((e.x / width.value) - 0.5) * 2 * TILT_DEG;
      // A short delay so a scroll that starts on the card never shows the press.
      pressed.value = withDelay(50, withSpring(1, { damping: 18, stiffness: 320 }));
    },
    onActivate: () => {
      'worklet';
      scheduleOnRN(open);
    },
    onFinalize: () => {
      'worklet';
      pressed.value = withSpring(0, { damping: 13, stiffness: 200 });
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const p = pressed.value;
    const a = appear.value;
    return {
      opacity: a,
      transform: [
        { perspective: 900 },
        { translateY: (1 - a) * 18 },
        { scale: 1 - 0.035 * p },
        { rotateX: `${tiltX.value * p}deg` },
        { rotateY: `${tiltY.value * p}deg` },
      ],
    };
  });

  const onLayout = (e: LayoutChangeEvent) => {
    width.value = e.nativeEvent.layout.width || 1;
    height.value = e.nativeEvent.layout.height || 1;
  };

  const countdown = countdownLabel(listing.auctionDate);
  const pill = COUNTDOWN_PILL[countdownTone(listing.auctionDate) ?? 'ended'];
  const drop = listing.priceDropPercentage != null && listing.priceDropPercentage > 0 ? Math.round(listing.priceDropPercentage) : null;

  return (
    <GestureDetector gesture={tap}>
      <Animated.View
        style={[styles.card, surface, cardStyle]}
        onLayout={onLayout}
        accessibilityRole="button"
        accessibilityLabel={`${listing.title}, ${formatINRCompact(listing.reservePrice)}`}
      >
        <View style={[styles.photoClip, { height: photoHeight }]}>
          {/* Keyed by listing so a recycled cell registers the new tag (Reanimated only re-registers on mount). */}
          <Animated.View
            key={listing.id}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceSunken }]}
            sharedTransitionTag={flags.photoTransition ? tag : undefined}
            sharedTransitionStyle={flags.photoTransition ? softSpring : undefined}
          >
            {listing.hasRealImages ? (
              <Image
                source={{ uri: listing.images[0] }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                placeholder={{ blurhash: PHOTO_BLURHASH[name] }}
                placeholderContentFit="cover"
                transition={220}
                cachePolicy="memory-disk"
                recyclingKey={listing.id}
                accessible={false}
              />
            ) : (
              <NoPhoto bucket={listing.typeBucket} />
            )}
          </Animated.View>
          <View style={styles.badges} pointerEvents="none">
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{titleCase(listing.typeBucket)}</Text>
            </View>
          </View>
          <LikeButton
            liked={liked}
            onChange={(next) => onLikeChange(listing, next)}
            blocks={tap}
            tone="card"
            style={styles.like}
          />
        </View>

        <View style={styles.body}>
          <ThemedText style={styles.title} numberOfLines={1}>
            {listing.title}
          </ThemedText>
          <ThemedText style={styles.location} tone="textMuted" numberOfLines={1}>
            {listing.locationLine || '—'}
          </ThemedText>
          <View style={styles.footer}>
            <ThemedText style={styles.price}>{formatINRCompact(listing.reservePrice)}</ThemedText>
            {drop != null && (
              <ThemedText style={styles.drop} tone="warningText">
                ↓ {drop}%
              </ThemedText>
            )}
            {!!countdown && (
              <View style={[styles.pill, { backgroundColor: colors[pill.bg] }]}>
                <ThemedText style={styles.pillText} tone={pill.fg}>
                  {countdown}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

/** Shown when the bank has not released photos: the category icon, clearly not a picture of the property. */
function NoPhoto({ bucket }: { bucket: TypeBucket }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.noPhoto, { backgroundColor: colors.accentSoft }]}>
      <Ionicons name={TYPE_ICONS[bucket]} size={28} color={colors.accent} />
      <View style={[styles.pending, { backgroundColor: colors.surface }]}>
        <ThemedText style={styles.pendingText} tone="textMuted">
          Photos pending
        </ThemedText>
      </View>
    </View>
  );
}

export const ListingCard = memo(ListingCardBase);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 18,
  },
  photoClip: { borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  badges: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 6 },
  badge: { backgroundColor: 'rgba(11,17,30,0.55)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: fonts.sansSemi, color: '#FFFFFF' },
  like: { position: 'absolute', right: 4, top: 4 },
  body: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
  title: { fontSize: 15, fontFamily: fonts.sansSemi },
  location: { fontSize: 12.5, fontFamily: fonts.sans, marginTop: 3 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  price: { fontSize: 17, fontFamily: fonts.sansBold },
  drop: { fontSize: 12, fontFamily: fonts.sansSemi },
  pill: { marginLeft: 'auto', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11.5, fontFamily: fonts.sansSemi },
  noPhoto: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  pending: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pendingText: { fontSize: 11, fontFamily: fonts.sansSemi },
});
