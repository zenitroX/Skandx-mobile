// Property detail screen.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Linking, Pressable, ScrollView, Share,
  StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EnquiryForm } from '@/components/EnquiryForm';
import { PlaceholderImage } from '@/components/PlaceholderImage';
import { StaleNotice } from '@/components/StaleNotice';
import { TypeBadge } from '@/components/TypeBadge';
import { colors } from '@/lib/colors';
import { countdownLabel, formatDate, formatINR, titleCase } from '@/lib/format';
import { useAuth } from '@/providers/AuthProvider';
import { MAX_COMPARE, useCompare } from '@/providers/CompareProvider';
import { recordView, useAuction, useToggleSaved, useWatchlistIds } from '@/hooks/queries';
import { config } from '@/lib/config';

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, error } = useAuction(id);
  const { user } = useAuth();
  const { ids: compareIds, has: inCompare, toggle: toggleCompare } = useCompare();
  const { data: watchlistIds } = useWatchlistIds();
  const toggleSaved = useToggleSaved();
  const [imgIndex, setImgIndex] = useState(0);
  // Keeps the enquiry form above the keyboard; the offset accounts for the stack header.
  const headerHeight = useHeaderHeight();

  const listing = data?.listing;
  const isSaved = !!listing && (watchlistIds ?? []).includes(listing.id);
  const isCompared = !!listing && inCompare(listing.id);

  // Record view
  const userId = user?.id;
  const listingId = listing?.id;
  useEffect(() => {
    if (userId && listingId) {
      recordView(userId, listingId);
    }
  }, [userId, listingId]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>Loading property…</Text>
      </View>
    );
  }

  if (isError || !listing) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{(error as any)?.status === 404 ? 'Property not found.' : 'Could not load property.'}</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const countdown = countdownLabel(listing.auctionDate);

  async function handleShare() {
    const webUrl = config.webUrl;
    const url = webUrl ? `${webUrl}/properties/${listing!.routeKey}` : null;
    await Share.share({ title: listing!.title, message: [listing!.title, url].filter(Boolean).join('\n') });
  }

  function handleSave() {
    if (!user) { router.push('/auth/sign-in'); return; }
    toggleSaved.mutate({ propertyId: listing!.id, save: !isSaved });
  }

  function handleCompare() {
    if (!isCompared && compareIds.length >= MAX_COMPARE) {
      alert(`You can compare up to ${MAX_COMPARE} properties. Remove one first.`);
      return;
    }
    toggleCompare(listing!.id);
  }

  function openPdf() {
    if (listing?.noticePdfUrl) Linking.openURL(listing.noticePdfUrl);
  }

  function openBidding() {
    if (listing?.biddingPortalUrl) Linking.openURL(listing.biddingPortalUrl);
  }

  const images = listing.images;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <StaleNotice source={data?.source} />

        {/* Gallery */}
        {images.length > 0 ? (
          <View>
            <Image
              source={{ uri: images[imgIndex] }}
              style={styles.mainImage}
              contentFit="cover"
              recyclingKey={images[imgIndex]}
            />
            {images.length > 1 && (
              <ScrollView horizontal style={styles.thumbRow} showsHorizontalScrollIndicator={false}>
                {images.map((uri, i) => (
                  <Pressable key={uri} onPress={() => setImgIndex(i)}>
                    <Image source={{ uri }} style={[styles.thumb, i === imgIndex && styles.thumbActive]} contentFit="cover" />
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        ) : (
          <PlaceholderImage size="full" />
        )}

        <View style={styles.body}>
          {/* Title + badges */}
          <View style={styles.row}>
            <TypeBadge bucket={listing.typeBucket} />
            {listing.possessionType && listing.possessionType !== 'UNKNOWN' && (
              <Text style={styles.possession}>{listing.possessionType === 'PHYSICAL' ? 'Physical possession' : 'Symbolic possession'}</Text>
            )}
          </View>
          <Text style={styles.title}>{listing.title}</Text>
          <Text style={styles.location}>{listing.locationLine || '—'}</Text>

          {/* Price block */}
          <View style={styles.priceBlock}>
            <View>
              <Text style={styles.priceLabel}>Reserve price</Text>
              <Text style={styles.price}>{formatINR(listing.reservePrice)}</Text>
            </View>
            {listing.priceDropPercentage != null && listing.priceDropPercentage > 0 && (
              <View style={styles.dropBadge}>
                <Text style={styles.dropText}>↓ {Math.round(listing.priceDropPercentage)}% lower</Text>
              </View>
            )}
          </View>
          <Row label="EMD" value={formatINR(listing.emdAmount)} />
          <Row label="Bid increment" value={formatINR(listing.bidIncrement)} />

          {/* Key dates */}
          <SectionTitle title="Key dates" />
          {listing.auctionDate && (
            <Row label="Auction date" value={`${formatDate(listing.auctionDate, true)}${countdown ? `  ·  ${countdown}` : ''}`} accent={countdown === 'Ended' ? undefined : colors.primary} />
          )}
          {listing.emdLastDate && <Row label="EMD deadline" value={formatDate(listing.emdLastDate, true)} />}
          {listing.inspectionInfo && <Row label="Inspection" value={listing.inspectionInfo} />}
          {listing.lastConfirmedAt && <Row label="Last confirmed" value={formatDate(listing.lastConfirmedAt)} />}

          {/* Location details */}
          <SectionTitle title="Location" />
          {listing.pattaOrDoorNo && <Row label="Patta / Door No." value={listing.pattaOrDoorNo} />}
          {listing.surveyNumbers.length > 0 && <Row label="Survey numbers" value={listing.surveyNumbers.join(', ')} />}
          {listing.areaDescription && <Row label="Area" value={listing.areaDescription} />}
          {listing.areaSqft != null && <Row label="Area (sqft)" value={listing.areaSqft.toLocaleString('en-IN')} />}
          {listing.boundaries && (
            <>
              <Text style={styles.miniTitle}>Boundaries</Text>
              {Object.entries(listing.boundaries)
                .filter(([, v]) => !!v)
                .map(([dir, val]) => <Row key={dir} label={titleCase(dir)} value={String(val)} />)}
            </>
          )}

          {/* Bank details */}
          <SectionTitle title="Bank" />
          <Row label="Bank" value={listing.bankName ?? '—'} />
          {listing.branchName && <Row label="Branch" value={listing.branchName} />}
          {listing.sourcePortal && <Row label="Portal" value={listing.sourcePortal} />}

          {/* Verification and risk */}
          {listing.verification?.status && (
            <>
              <SectionTitle title="Verification" />
              <Row label="Status" value={titleCase(listing.verification.status)} />
              {listing.verification.reviewed_at && <Row label="Reviewed" value={formatDate(listing.verification.reviewed_at)} />}
            </>
          )}
          {listing.riskDisclosures.length > 0 && (
            <>
              <SectionTitle title="Risk disclosures" />
              {listing.riskDisclosures.map((r, i) => (
                <Text key={i} style={styles.risk}>• {r}</Text>
              ))}
            </>
          )}

          {listing.description && (
            <>
              <SectionTitle title="Description" />
              <Text style={styles.desc}>{listing.description}</Text>
            </>
          )}

          <EnquiryForm property={{ id: listing.id, title: listing.title }} />

          {/* Action buttons */}
          <View style={styles.actions}>
            {listing.noticePdfUrl && (
              <ActionBtn label="Bank notice PDF" onPress={openPdf} secondary />
            )}
            {listing.biddingPortalUrl && (
              <ActionBtn label="Bid on bank portal ↗" onPress={openBidding} />
            )}
            <ActionBtn
              label={user ? (isSaved ? 'Remove from watchlist' : 'Save to watchlist') : 'Sign in to save'}
              onPress={handleSave}
              secondary
            />
            <ActionBtn
              label={isCompared ? 'Remove from compare' : compareIds.length >= MAX_COMPARE ? 'Compare full (remove one first)' : 'Add to compare'}
              onPress={handleCompare}
              secondary
            />
            <ActionBtn label="Talk to an advisor" onPress={() => {
              if (!user) { router.push('/auth/sign-in'); return; }
              router.push({ pathname: '/advisor/[id]', params: { id: listing!.id } });
            }} />
            <ActionBtn label="Share" onPress={handleShare} secondary />
          </View>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Compare bar */}
      {compareIds.length > 0 && (
        <View style={styles.compareBar}>
          <Text style={styles.compareBarText}>{compareIds.length} / {MAX_COMPARE} selected for compare</Text>
          <TouchableOpacity onPress={() => router.push('/compare')}>
            <Text style={styles.compareBarLink}>Compare →</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View style={rowStyles.container}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={[rowStyles.value, accent ? { color: accent } : null]}>{value}</Text>
    </View>
  );
}
const rowStyles = StyleSheet.create({
  container: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  label: { flex: 1, fontSize: 13, color: colors.textSecondary },
  value: { flex: 1.5, fontSize: 13, color: colors.textPrimary, textAlign: 'right' },
});

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function ActionBtn({ label, onPress, secondary }: { label: string; onPress(): void; secondary?: boolean }) {
  return (
    <TouchableOpacity style={[styles.actionBtn, secondary && styles.actionBtnSecondary]} onPress={onPress}>
      <Text style={[styles.actionBtnText, secondary && styles.actionBtnTextSecondary]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, color: colors.textSecondary },
  errorText: { fontSize: 16, color: colors.error, textAlign: 'center' },
  backBtn: { marginTop: 16, padding: 12 },
  backBtnText: { color: colors.primary, fontSize: 14 },
  mainImage: { width: '100%', height: 240 },
  thumbRow: { paddingHorizontal: 8, paddingVertical: 8 },
  thumb: { width: 60, height: 60, borderRadius: 6, marginRight: 6 },
  thumbActive: { borderWidth: 2, borderColor: colors.primary },
  body: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  possession: { fontSize: 12, color: colors.textSecondary },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  location: { fontSize: 13, color: colors.textSecondary, marginBottom: 16 },
  priceBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  priceLabel: { fontSize: 11, color: colors.textSecondary },
  price: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
  dropBadge: { marginLeft: 12, backgroundColor: colors.warningSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  dropText: { fontSize: 12, fontWeight: '600', color: colors.warningText },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginTop: 20, marginBottom: 6 },
  miniTitle: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginTop: 10, marginBottom: 4 },
  risk: { fontSize: 12, color: colors.error, marginBottom: 4 },
  desc: { fontSize: 13, color: colors.textPrimary, lineHeight: 20 },
  actions: { gap: 10, marginTop: 24 },
  actionBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  actionBtnSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  actionBtnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  actionBtnTextSecondary: { color: colors.textPrimary },
  compareBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, backgroundColor: colors.primaryLight, borderTopWidth: 1, borderColor: colors.border },
  compareBarText: { fontSize: 13, color: colors.primary },
  compareBarLink: { fontSize: 13, fontWeight: '700', color: colors.primary },
});
