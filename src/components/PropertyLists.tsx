// The user's lists: saved properties (Saved tab) and advisor requests (their own screen).
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AuctionPill } from '@/components/AuctionPill';
import { Ionicons } from '@/components/Ionicons';
import { useAuctionsByIds, useMyLeads, useToggleSaved, useWatchlistIds } from '@/hooks/queries';
import { formatDate, formatINRCompact, titleCase } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

const leadTones = (colors: LegacyColors): Record<string, { bg: string; fg: string }> => ({
  REQUEST_RECEIVED: { bg: colors.primaryLight, fg: colors.primary },
  CONTACTED: { bg: colors.warningSoft, fg: colors.warningText },
  IN_PROGRESS: { bg: colors.primaryLight, fg: colors.primary },
  CLOSED: { bg: colors.successSoft, fg: colors.successText },
});

const openProperty = (l: Listing) => router.push({ pathname: '/property/[id]', params: { id: l.routeKey } });

export function WatchRow({ listing, trailing }: { listing: Listing; trailing?: ReactNode }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const sub = [listing.locationLine, listing.bankName].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity style={styles.row} onPress={() => openProperty(listing)} activeOpacity={0.8}>
      {listing.hasPhotos ? (
        <Image source={{ uri: listing.images[0] }} style={styles.thumb} contentFit="cover" recyclingKey={listing.id} />
      ) : (
        <View style={[styles.thumb, styles.thumbEmpty]}>
          <Ionicons name="business-outline" size={20} color={colors.textDisabled} />
        </View>
      )}
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          <Text style={styles.rowTitle} numberOfLines={1}>{listing.title}</Text>
          {trailing}
        </View>
        {!!sub && <Text style={styles.rowSub} numberOfLines={1}>{sub}</Text>}
        <View style={styles.rowFoot}>
          <Text style={styles.rowPrice}>
            {formatINRCompact(listing.reservePrice)}
            <Text style={styles.rowDate}>{listing.auctionDate ? `  ·  ${formatDate(listing.auctionDate)}` : ''}</Text>
          </Text>
          <AuctionPill date={listing.auctionDate} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function SavedList() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: ids, isLoading, isLoadingError, refetch } = useWatchlistIds();
  const found = useAuctionsByIds(ids ?? []);
  const listings = found.data;
  const toggleSaved = useToggleSaved();

  if (isLoading || found.isLoading) return <ActivityIndicator color={colors.primary} style={styles.loading} />;
  if (isLoadingError || found.isLoadingError) {
    return <Empty text="Couldn't load your saved properties. Tap to try again." onPress={() => { void refetch(); void found.refetch(); }} />;
  }
  if (!ids?.length) return <Empty text="No saved properties yet. Tap the heart on a listing to save it." />;

  return (
    <View>
      {(listings ?? []).map((l) => (
        <WatchRow
          key={l.id}
          listing={l}
          trailing={
            <TouchableOpacity
              onPress={() => toggleSaved.mutate({ propertyId: l.id, save: false })}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${l.title} from saved`}
            >
              <Ionicons name="heart" size={18} color={colors.heart} />
            </TouchableOpacity>
          }
        />
      ))}
    </View>
  );
}

export function EnquiryList() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { user, initializing } = useAuth();
  const { data: leads, isLoading, isLoadingError, refetch } = useMyLeads();

  if (initializing || isLoading) return <ActivityIndicator color={colors.primary} style={styles.loading} />;
  if (!user) return <Empty text="Tap to sign in and see your advisor requests." onPress={() => router.push('/auth/sign-in')} />;
  if (isLoadingError) return <Empty text="Couldn't load your requests. Tap to try again." onPress={() => void refetch()} />;
  if (!leads?.length) return <Empty text="No advisor requests yet. Tap “Talk to an advisor” on a property to ask our desk." />;

  return (
    <View>
      {leads.map((lead) => {
        const tone = leadTones(colors)[lead.status] ?? { bg: colors.neutralSoft, fg: colors.neutralText };
        return (
          <TouchableOpacity
            key={lead.id}
            style={styles.leadRow}
            onPress={() => router.push({ pathname: '/request/[id]', params: { id: lead.id } })}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>{lead.propertyTitle ?? lead.propertyId}</Text>
              <Text style={styles.rowSub}>{titleCase(lead.inquiryType)}  ·  {formatDate(lead.createdAt)}</Text>
              {/* Under the text: beside it, the status left too little width for the title and date. */}
              <View style={[styles.statusPill, styles.leadStatus, { backgroundColor: tone.bg }]}>
                <Text style={[styles.statusText, { color: tone.fg }]}>{titleCase(lead.status)}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textDisabled} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Empty({ text, onPress }: { text: string; onPress?(): void }) {
  const styles = useLegacyStyles(makeStyles);
  return <Text style={styles.empty} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}>{text}</Text>;
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  loading: { marginVertical: 28 },
  empty: { textAlign: 'center', fontSize: 13, lineHeight: 19, fontFamily: fonts.sans, color: colors.textSecondary, marginVertical: 28, paddingHorizontal: 12 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  thumb: { width: 60, height: 60, borderRadius: 10 },
  thumbEmpty: { backgroundColor: colors.surfaceHover, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minWidth: 0, gap: 3 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { flex: 1, fontSize: 14, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  rowSub: { fontSize: 12, fontFamily: fonts.sans, color: colors.textSecondary },
  rowFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 },
  rowPrice: { flexShrink: 1, fontSize: 13, fontFamily: fonts.sansSemi, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  rowDate: { fontSize: 12, fontFamily: fonts.sans, color: colors.textSecondary },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11, fontFamily: fonts.sansSemi },
  leadStatus: { alignSelf: 'flex-start', marginTop: 6 },
  leadRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
