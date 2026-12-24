// Listing card for Home and the Listings tab: photo, then the name
// and reserve price, then place and days to the auction.
// The whole card opens the property page, where the advisor and bidding buttons are.
import { Ionicons } from './Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { auctionStatus } from '@/lib/display';
import { formatINRCompact } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import { PlaceholderImage } from './PlaceholderImage';
import { SamplePhotoTag } from './SamplePhotoTag';

interface Props {
  listing: Listing;
  onPress(): void;
}

export function ListingCard({ listing, onPress }: Props) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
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

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
            <Text style={styles.price}>
              {listing.reservePrice != null ? formatINRCompact(listing.reservePrice) : 'On request'}
            </Text>
          </View>
          <View style={styles.metaLine}>
            <View style={styles.place}>
              <Ionicons name="location-outline" size={15} color={colors.primary} />
              <Text style={styles.metaText} numberOfLines={1}>{listing.locationLine || 'Location as per notice'}</Text>
            </View>
            <View style={styles.date}>
              <Ionicons name="calendar-outline" size={15} color={colors.accent} />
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
