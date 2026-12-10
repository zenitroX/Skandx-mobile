import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { colors } from '@/lib/colors';
import { countdownLabel, formatINRCompact } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { PlaceholderImage } from './PlaceholderImage';
import { TypeBadge } from './TypeBadge';

interface Props {
  listing: Listing;
  onPress(): void;
  compact?: boolean;
}

export function ListingCard({ listing, onPress, compact = false }: Props) {
  const countdown = countdownLabel(listing.auctionDate);
  const ended = countdown === 'Ended';

  return (
    <TouchableOpacity onPress={onPress} style={styles.card} activeOpacity={0.85}>
      {listing.hasRealImages ? (
        <Image
          source={{ uri: listing.images[0] }}
          style={[styles.image, compact && styles.imageCompact]}
          contentFit="cover"
          recyclingKey={listing.id}
        />
      ) : (
        <PlaceholderImage size={compact ? 'card' : 'card'} />
      )}

      <View style={styles.body}>
        <View style={styles.row}>
          <TypeBadge bucket={listing.typeBucket} />
          {listing.possessionType && listing.possessionType !== 'UNKNOWN' && (
            <Text style={styles.possession}>{listing.possessionType === 'PHYSICAL' ? 'Physical' : 'Symbolic'}</Text>
          )}
        </View>

        <Text style={styles.title} numberOfLines={2}>{listing.title}</Text>
        <Text style={styles.location} numberOfLines={1}>{listing.locationLine || '—'}</Text>

        <View style={styles.footer}>
          <Text style={styles.price}>{formatINRCompact(listing.reservePrice)}</Text>
          {listing.priceDropPercentage != null && listing.priceDropPercentage > 0 && (
            <Text style={styles.drop}>↓ {Math.round(listing.priceDropPercentage)}%</Text>
          )}
          {!!countdown && (
            <Text style={[styles.countdown, ended && styles.countdownEnded]}>{countdown}</Text>
          )}
        </View>

        <Text style={styles.bank} numberOfLines={1}>{listing.bankName ?? '—'}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginHorizontal: 12,
    marginVertical: 6,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  image: { height: 160, width: '100%' },
  imageCompact: { height: 120 },
  body: { padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  possession: { fontSize: 11, color: colors.textSecondary, backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  title: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 2 },
  location: { fontSize: 12, color: colors.textSecondary, marginBottom: 8 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  price: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  drop: { fontSize: 12, fontWeight: '600', color: colors.warningText },
  countdown: { fontSize: 12, color: colors.primary, marginLeft: 'auto' },
  countdownEnded: { color: colors.textDisabled },
  bank: { fontSize: 11, color: colors.textSecondary },
});
