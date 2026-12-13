// Listing detail. Opens as a transparent screen over the list: the card photo grows into the
// gallery (shared element), photos swipe sideways, and dragging down (on the photo, or anywhere
// while scrolled to the top) shrinks the page and reveals the list until it closes.
import { Ionicons } from '@/components/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  KeyboardAvoidingView, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { ScrollView, usePanGesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { DetailHeader, HEADER_DISC } from '@/components/DetailHeader';
import { EnquiryForm } from '@/components/EnquiryForm';
import { LikeButton } from '@/components/LikeButton';
import { PhotoGallery } from '@/components/PhotoGallery';
import { ShareButton } from '@/components/ShareButton';
import { StaleNotice } from '@/components/StaleNotice';
import { flags } from '@/lib/flags';
import { countdownLabel, formatDate, formatINR, titleCase } from '@/lib/format';
import { portalHost } from '@/lib/listing';
import { withSharedBoundary } from '@/lib/sharedTransition';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';
import { MAX_COMPARE, useCompare } from '@/providers/CompareProvider';
import { recordView, useAuction, useLikes } from '@/services';
import { ThemedText, ThemedView, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

const CLOSE_DISTANCE = 140;
/** Extra scroll space under the page while the compare bar is showing, so it never covers the buttons. */
const COMPARE_BAR_SPACE = 56;

function ListingDetailScreen() {
  const params = useLocalSearchParams<{ id: string; photo?: string; tag?: string }>();
  const { data, isLoading, isError, error } = useAuction(params.id);
  const { user } = useAuth();
  const likes = useLikes();
  const { ids: compareIds, has: inCompare, toggle: toggleCompare } = useCompare();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const listing = data?.listing;
  // The photo from the card renders on the first frame (the shared transition needs it mounted
  // immediately); the rest arrive with the listing. The photo comes from the link, so once the listing
  // is loaded it stays first only if it is one of the listing's own photos.
  const images = useMemo(() => {
    const photo = params.photo && /^https?:\/\//i.test(params.photo) ? params.photo : undefined;
    const loaded = listing?.images;
    if (!loaded) return photo ? [photo] : [];
    const first = photo && loaded.includes(photo) ? photo : loaded[0];
    return first ? [first, ...loaded.filter((u) => u !== first)] : [];
  }, [listing?.images, params.photo]);
  // Without photos the gallery is only a short category placeholder under the header.
  const galleryHeight = images.length > 0 ? Math.round(width * 0.82) : insets.top + 200;

  const userId = user?.id;
  const listingId = listing?.id;
  useEffect(() => {
    if (userId && listingId) void recordView(userId, listingId);
  }, [userId, listingId]);

  // ---- Drag down to close ----
  const dragY = useSharedValue(0);
  const atTop = useSharedValue(true);
  // Page scroll offset, drives the header's fade into the titled glass bar.
  const scrollY = useSharedValue(0);
  const closing = useRef(false);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const pagePan = usePanGesture({
    enabled: flags.photoTransition,
    activeOffsetY: 14,
    failOffsetX: [-16, 16],
    onUpdate: (e) => {
      'worklet';
      dragY.value = atTop.value ? Math.max(0, e.translationY) : 0;
    },
    onDeactivate: (e) => {
      'worklet';
      if (atTop.value && (e.translationY > CLOSE_DISTANCE || e.velocityY > 1000)) scheduleOnRN(close);
      else dragY.value = withSpring(0, { damping: 18, stiffness: 220 });
    },
  });

  const pageStyle = useAnimatedStyle(() => {
    const d = dragY.value;
    return {
      borderRadius: interpolate(d, [0, 160], [0, 28], Extrapolation.CLAMP),
      transform: [
        { translateY: d * 0.85 },
        { scale: interpolate(d, [0, 400], [1, 0.9], Extrapolation.CLAMP) },
      ],
    };
  });
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dragY.value, [0, 320], [1, 0.1], Extrapolation.CLAMP),
  }));

  const countdown = countdownLabel(listing?.auctionDate);
  const isCompared = !!listing && inCompare(listing.id);
  const compareFull = !isCompared && compareIds.length >= MAX_COMPARE;
  // The public auction site, from the bid link. source_portal can hold an internal scraper name.
  const portal = portalHost(listing?.biddingPortalUrl);

  return (
    <View style={styles.flex}>
      {/* The opaque page background; fades while dragging so the list shows through. */}
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]} pointerEvents="none">
        <ThemedView style={styles.flex} />
      </Animated.View>

      <GestureDetector gesture={pagePan}>
        <Animated.View style={[styles.flex, styles.page, pageStyle]}>
          <KeyboardAvoidingView style={styles.flex} behavior="padding">
            <ScrollView
              simultaneousWith={pagePan}
              bounces={false}
              scrollEventThrottle={16}
              onScroll={(e) => {
                const y = e.nativeEvent.contentOffset.y;
                atTop.value = y <= 0;
                scrollY.value = Math.max(0, y);
              }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: insets.bottom + 32 + (compareIds.length > 0 ? COMPARE_BAR_SPACE : 0) }}
            >
              <PhotoGallery
                images={images}
                tag={params.tag}
                height={galleryHeight}
                topInset={insets.top}
                bucket={listing?.typeBucket}
              />

              <ThemedView style={styles.body}>
                <StaleNotice source={data?.source} />
                {isLoading && !listing ? (
                  <ThemedText tone="textMuted" style={styles.muted}>
                    Loading property…
                  </ThemedText>
                ) : null}
                {isError && !listing ? (
                  <ThemedText tone="danger" style={styles.muted}>
                    {(error as { status?: number } | null)?.status === 404 ? 'Property not found.' : 'Could not load property.'}
                  </ThemedText>
                ) : null}

                {listing ? (
                  <>
                    <View style={styles.badgeRow}>
                      <View style={[styles.typeBadge, { backgroundColor: colors.accentSoft }]}>
                        <Text style={[styles.typeBadgeText, { color: colors.accent }]}>{titleCase(listing.typeBucket)}</Text>
                      </View>
                      {listing.possessionType && listing.possessionType !== 'UNKNOWN' ? (
                        <ThemedText tone="textMuted" style={styles.small}>
                          {listing.possessionType === 'PHYSICAL' ? 'Physical possession' : 'Symbolic possession'}
                        </ThemedText>
                      ) : null}
                    </View>
                    <ThemedText style={styles.title}>{listing.title}</ThemedText>
                    <ThemedText tone="textMuted" style={styles.location}>
                      {listing.locationLine || '—'}
                    </ThemedText>

                    <View style={styles.priceBlock}>
                      <View>
                        <ThemedText tone="textMuted" style={styles.small}>
                          Reserve price
                        </ThemedText>
                        <ThemedText style={styles.price}>{formatINR(listing.reservePrice)}</ThemedText>
                      </View>
                      {listing.priceDropPercentage != null && listing.priceDropPercentage > 0 ? (
                        <ThemedView bg="warningSoft" style={styles.dropBadge}>
                          <ThemedText tone="warningText" style={styles.dropText}>
                            ↓ {Math.round(listing.priceDropPercentage)}% lower
                          </ThemedText>
                        </ThemedView>
                      ) : null}
                    </View>
                    <Row label="EMD" value={formatINR(listing.emdAmount)} />
                    <Row label="Bid increment" value={formatINR(listing.bidIncrement)} />

                    <Section title="Key dates" />
                    {listing.auctionDate ? (
                      <Row
                        label="Auction date"
                        value={`${formatDate(listing.auctionDate, true)}${countdown ? `  ·  ${countdown}` : ''}`}
                        accent={countdown !== 'Ended'}
                      />
                    ) : null}
                    {listing.emdLastDate ? <Row label="EMD deadline" value={formatDate(listing.emdLastDate, true)} /> : null}
                    {listing.inspectionInfo ? <Row label="Inspection" value={listing.inspectionInfo} /> : null}
                    {listing.lastConfirmedAt ? <Row label="Last confirmed" value={formatDate(listing.lastConfirmedAt)} /> : null}

                    <Section title="Location" />
                    {listing.pattaOrDoorNo ? <Row label="Patta / Door No." value={listing.pattaOrDoorNo} /> : null}
                    {listing.surveyNumbers.length > 0 ? <Row label="Survey numbers" value={listing.surveyNumbers.join(', ')} /> : null}
                    {listing.areaDescription ? <Row label="Area" value={listing.areaDescription} /> : null}
                    {listing.areaSqft != null ? <Row label="Area (sqft)" value={listing.areaSqft.toLocaleString('en-IN')} /> : null}
                    {listing.boundaries
                      ? Object.entries(listing.boundaries)
                          .filter(([, v]) => !!v)
                          .map(([dir, val]) => <Row key={dir} label={`Boundary ${titleCase(dir)}`} value={String(val)} />)
                      : null}

                    <Section title="Bank" />
                    <Row label="Bank" value={listing.bankName ?? '—'} />
                    {listing.branchName ? <Row label="Branch" value={listing.branchName} /> : null}
                    {portal ? <Row label="Portal" value={portal} /> : null}

                    {listing.verification?.status ? (
                      <>
                        <Section title="Verification" />
                        <Row label="Status" value={titleCase(listing.verification.status)} />
                        {listing.verification.reviewed_at ? (
                          <Row label="Reviewed" value={formatDate(listing.verification.reviewed_at)} />
                        ) : null}
                      </>
                    ) : null}
                    {listing.riskDisclosures.length > 0 ? (
                      <>
                        <Section title="Risk disclosures" />
                        {listing.riskDisclosures.map((r, i) => (
                          <ThemedText key={i} tone="danger" style={styles.risk}>
                            • {r}
                          </ThemedText>
                        ))}
                      </>
                    ) : null}
                    {listing.description ? (
                      <>
                        <Section title="Description" />
                        <ThemedText style={styles.desc}>{listing.description}</ThemedText>
                      </>
                    ) : null}

                    <EnquiryForm property={{ id: listing.id, title: listing.title }} />

                    {/* SKANDX does not run auctions or take bids: bids go through the bank's portal. */}
                    <View style={styles.actions}>
                      {listing.biddingPortalUrl ? (
                        <ActionButton label="Bid on the bank's portal ↗" onPress={() => void Linking.openURL(listing.biddingPortalUrl!)} />
                      ) : null}
                      <View style={styles.iconRow}>
                        {listing.noticePdfUrl ? (
                          <IconAction
                            icon="document-text-outline"
                            label="Bank notice PDF"
                            onPress={() => router.push({ pathname: '/pdf', params: { id: listing.routeKey } })}
                          />
                        ) : null}
                        <IconAction
                          icon={isCompared ? 'checkmark-circle-outline' : 'git-compare-outline'}
                          label={isCompared ? 'Remove from compare' : compareFull ? 'Compare full' : 'Add to compare'}
                          disabled={compareFull}
                          onPress={() => toggleCompare(listing.id)}
                        />
                        <IconAction
                          icon="chatbubbles-outline"
                          label="Talk to an advisor"
                          onPress={() => {
                            if (!user) router.push('/auth/sign-in');
                            else router.push({ pathname: '/advisor/[id]', params: { id: listing.id } });
                          }}
                        />
                      </View>
                    </View>
                  </>
                ) : null}
              </ThemedView>
            </ScrollView>
          </KeyboardAvoidingView>

          {/* Header: transparent over the photo, then a titled glass bar once the page scrolls. */}
          <DetailHeader
            scrollY={scrollY}
            title={listing?.title ?? ''}
            onClose={close}
            right={
              <>
                {flags.share && listing ? (
                  <View style={HEADER_DISC}>
                    <ShareButton listing={listing} />
                  </View>
                ) : null}
                {listing ? (
                  <LikeButton liked={likes.isLiked(listing.id)} onChange={(next) => likes.setLiked(listing.id, next)} />
                ) : null}
              </>
            }
          />

          {compareIds.length > 0 ? (
            <ThemedView bg="accentSoft" style={[styles.compareBar, { paddingBottom: insets.bottom + 12 }]}>
              <ThemedText tone="accent" style={styles.small}>
                {compareIds.length} / {MAX_COMPARE} selected for compare
              </ThemedText>
              <Pressable onPress={() => router.push('/compare')} hitSlop={8}>
                <ThemedText tone="accent" style={styles.compareLink}>
                  Compare →
                </ThemedText>
              </Pressable>
            </ThemedView>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function Section({ title }: { title: string }) {
  const styles = useThemedStyles(makeStyles);
  return <ThemedText style={styles.section}>{title}</ThemedText>;
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <ThemedText tone="textMuted" style={styles.rowLabel}>
        {label}
      </ThemedText>
      <ThemedText tone={accent ? 'accent' : 'text'} style={styles.rowValue}>
        {value}
      </ThemedText>
    </View>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress(): void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]} accessibilityRole="button">
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

/** One of the equal-width secondary actions under the main button: icon over a short label. */
function IconAction({ icon, label, onPress, disabled = false }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress(): void;
  disabled?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.iconAction, pressed && styles.pressed, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Ionicons name={icon} size={22} color={colors.accent} />
      <ThemedText style={styles.iconActionText} numberOfLines={2}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export default withSharedBoundary(ListingDetailScreen, 'photoTransition');

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    page: { overflow: 'hidden' },
    body: { paddingHorizontal: 20, paddingTop: 18 },
    muted: { fontSize: 14, fontFamily: fonts.sans, paddingVertical: 24, textAlign: 'center' },
    badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    typeBadge: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 },
    typeBadgeText: { fontSize: 11.5, fontFamily: fonts.sansSemi },
    small: { fontSize: 12.5, fontFamily: fonts.sans },
    title: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 30 },
    location: { fontSize: 13.5, fontFamily: fonts.sans, marginTop: 4, marginBottom: 18 },
    priceBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    price: { fontSize: 26, fontFamily: fonts.sansBold },
    dropBadge: { marginLeft: 12, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    dropText: { fontSize: 12, fontFamily: fonts.sansSemi },
    section: { fontFamily: fonts.serif, fontSize: 18, marginTop: 26, marginBottom: 6 },
    row: { flexDirection: 'row', paddingVertical: 9, gap: 12 },
    rowLabel: { flex: 1, fontSize: 13.5, fontFamily: fonts.sans },
    rowValue: { flex: 1.5, fontSize: 13.5, fontFamily: fonts.sansMedium, textAlign: 'right' },
    risk: { fontSize: 13, fontFamily: fonts.sans, marginBottom: 4 },
    desc: { fontSize: 14, fontFamily: fonts.sans, lineHeight: 21 },
    actions: { gap: 10, marginTop: 24 },
    actionBtn: { backgroundColor: c.accent, borderRadius: 26, height: 52, alignItems: 'center', justifyContent: 'center' },
    actionText: { color: c.onAccent, fontSize: 15, fontFamily: fonts.sansSemi },
    iconRow: { flexDirection: 'row', gap: 10 },
    iconAction: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
      paddingVertical: 12,
      paddingHorizontal: 6,
      borderRadius: 16,
      backgroundColor: c.surfaceSunken,
    },
    iconActionText: { fontSize: 12, lineHeight: 16, fontFamily: fonts.sansMedium, textAlign: 'center' },
    disabled: { opacity: 0.5 },
    pressed: { transform: [{ scale: 0.98 }] },
    compareBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
    },
    compareLink: { fontSize: 13, fontFamily: fonts.sansSemi },
  });
