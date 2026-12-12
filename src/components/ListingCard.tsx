// Listing card for the Listings tab, in the same style as the Home card: photo, then the name
// and reserve price, then place and days to the auction. Save and share sit on the photo.
// The whole card opens the property page, where the advisor and bidding buttons are.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useToggleSaved, useWatchlistIds } from '@/hooks/queries';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { auctionStatus } from '@/lib/display';
import { formatINRCompact } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { shareListing } from '@/lib/share';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';
import { PlaceholderImage } from './PlaceholderImage';
import { SamplePhotoTag } from './SamplePhotoTag';

interface Props {
  listing: Listing;
  onPress(): void;
}

export function ListingCard({ listing, onPress }: Props) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { user } = useAuth();
  const { data: savedIds } = useWatchlistIds();
  const toggleSaved = useToggleSaved();
  const saved = !!savedIds?.includes(listing.id);

  function onSave() {
    if (!user) { router.push('/auth/sign-in'); return; }
    toggleSaved.mutate({ propertyId: listing.id, save: !saved });
  }

  // "In 2 days", "In 10 days", "Today" or "Auction closed", counted in Indian calendar days.
  const auction = auctionStatus(listing.auctionDate)?.text ?? 'To be announced';

  return (
    <TouchableOpacity onPress={onPress} style={styles.outer} activeOpacity={0.9} accessibilityRole="button">
      <View style={styles.card}>
        {listing.hasPhotos ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} contentFit="cover" recyclingKey={listing.id} />
        ) : (
          <PlaceholderImage style={styles.image} />
        )}
        {listing.samplePhotos && <SamplePhotoTag />}

        {/* On the photo: save and share as round glass buttons */}
        <View style={styles.overlayRight}>
          <TouchableOpacity
            onPress={onSave}
            style={styles.glassBtn}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remove from saved' : 'Save property'}
            accessibilityState={{ selected: saved }}
          >
            <Ionicons name={saved ? 'heart' : 'heart-outline'} size={20} color={saved ? colors.heart : colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void shareListing(listing)}
            style={styles.glassBtn}
            accessibilityRole="button"
            accessibilityLabel="Share property"
          >
            <Ionicons name="share-social-outline" size={19} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
            <Text style={styles.price}>
              {listing.reservePrice != null ? formatINRCompact(listing.reservePrice) : 'On request'}
            </Text>
          </View>
          <View style={styles.metaLine}>
            <View style={styles.place}>
              <Ionicons name="location" size={15} color={colors.primary} />
              <Text style={styles.metaText} numberOfLines={1}>{listing.locationLine || 'Location as per notice'}</Text>
            </View>
            <View style={styles.date}>
              <Ionicons name="calendar" size={15} color={colors.accentDeep} />
              <Text style={[styles.metaText, styles.dateText]}>{auction}</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  outer: {
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  card: { borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  image: { width: '100%', aspectRatio: 16 / 10, height: undefined },
  overlayRight: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 8 },
  glassBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.glassSolid, alignItems: 'center', justifyContent: 'center' },

  body: { paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  title: { flex: 1, fontFamily: fonts.serif, fontSize: 17, color: colors.textPrimary },
  price: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  // Place and auction date share one line: the place shortens with "…", the date stays whole.
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  place: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  date: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { flexShrink: 1, fontSize: 12, fontFamily: fonts.sans, color: colors.textSecondary },
  dateText: { fontVariant: ['tabular-nums'] },
});
