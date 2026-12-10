import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { countdownLabel, formatINRCompact } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import { PlaceholderImage } from './PlaceholderImage';
import { TypeBadge } from './TypeBadge';

/** Large horizontal card for the home screen's featured row. */
export function FeaturedCard({ listing, onPress }: { listing: Listing; onPress(): void }) {
  const styles = useLegacyStyles(makeStyles);
  const countdown = countdownLabel(listing.auctionDate);

  return (
    <TouchableOpacity onPress={onPress} style={styles.card} activeOpacity={0.9}>
      {listing.hasRealImages ? (
        <Image
          source={{ uri: listing.images[0] }}
          style={styles.image}
          contentFit="cover"
          recyclingKey={listing.id}
        />
      ) : (
        <PlaceholderImage size="card" />
      )}

      <View style={styles.body}>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatINRCompact(listing.reservePrice)}</Text>
          {!!countdown && <Text style={styles.countdown}>{countdown}</Text>}
        </View>
        <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
        <Text style={styles.location} numberOfLines={1}>{listing.locationLine || '—'}</Text>
        <View style={styles.metaRow}>
          <TypeBadge bucket={listing.typeBucket} />
          {listing.areaSqft != null && (
            <Text style={styles.meta} numberOfLines={1}>
              {Math.round(listing.areaSqft).toLocaleString('en-IN')} sq ft
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  card: {
    width: 260,
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  image: { height: 150, width: '100%' },
  body: { padding: 12, gap: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontFamily: fonts.sansBold, fontSize: 17, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  countdown: { fontSize: 12, color: colors.primary, fontFamily: fonts.sansMedium },
  title: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.textPrimary },
  location: { fontSize: 12, color: colors.textSecondary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  meta: { fontSize: 12, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
});
