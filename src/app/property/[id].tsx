// Property detail screen: photos, price and auction schedule, property facts, bank
// documents, verification and risks, with the main actions in a bar at the bottom.
// Layout and tokens follow DESIGN.md: cards separated by surface and shadow, serif
// headings, tabular numbers, and the gold button only for the contact CTA.
import { Ionicons } from '@/components/Ionicons';
import { palettes } from '@/theme';
import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  ActivityIndicator, FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, Text,
  TouchableOpacity, useWindowDimensions, View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { PhotoViewer } from '@/components/PhotoViewer';
import { PlaceholderImage } from '@/components/PlaceholderImage';
import { SamplePhotoTag } from '@/components/SamplePhotoTag';
import { StaleNotice } from '@/components/StaleNotice';
import { TypeBadge } from '@/components/TypeBadge';
import { recordView, useAuction, useToggleSaved, useWatchlistIds } from '@/hooks/queries';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { config } from '@/lib/config';
import { countdownLabel, formatDate, formatINR, formatINRCompact, titleCase } from '@/lib/format';
import { INDEPENDENCE_NOTICE } from '@/lib/disclaimer';
import type { Listing } from '@/lib/listing';
import {
  keyFacts, NOT_STATED, onlyCityKnown, pageIndex, possessionLabel, repeatsText, restatesArea, shareText, statedText,
  verificationChecks, type KeyFactKind, type VerificationCheck,
} from '@/lib/propertyDetail';
import { FLOATING_BAR_HEIGHT, FLOATING_BAR_INSET, FLOATING_BAR_RADIUS, floatingBarFrame } from '@/lib/floatingBar';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';

type IconName = keyof typeof Ionicons.glyphMap;

const H_PAD = 16;
const HERO_HEIGHT = 250;
const THUMB_W = 72;
const THUMB_GAP = 8;
/** Photos slide to the next one on their own after this long; a swipe or the full-screen view pauses it. */
const AUTO_ADVANCE_MS = 4000;

const FACT_ICONS: Record<KeyFactKind, IconName> = {
  area: 'resize-outline',
  builtUp: 'cube-outline',
  beds: 'bed-outline',
  baths: 'water-outline',
  furnishing: 'home-outline',
};

const money = (value: number | null) => (value == null ? NOT_STATED : formatINR(value));

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/');
}

export default function PropertyDetailScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch, isRefetching } = useAuction(id);
  const { user } = useAuth();
  const { data: watchlistIds } = useWatchlistIds();
  const toggleSaved = useToggleSaved();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const barFrame = floatingBarFrame(windowWidth, insets.bottom);

  const listing = data?.listing;
  const isSaved = !!listing && (watchlistIds ?? []).includes(listing.id);

  // Record view
  const userId = user?.id;
  const listingId = listing?.id;
  useEffect(() => {
    if (userId && listingId) {
      recordView(userId, listingId);
    }
  }, [userId, listingId]);

  if (isLoading) return <DetailSkeleton />;

  if (isError || !listing) {
    return (
      <ErrorState
        notFound={(error as any)?.status === 404}
        retrying={isRefetching}
        onRetry={() => void refetch()}
      />
    );
  }

  const l: Listing = listing;

  async function handleShare() {
    await Share.share({ title: l.title, message: shareText(l, config.webUrl) });
  }

  function handleSave() {
    if (!user) { router.push('/auth/sign-in'); return; }
    toggleSaved.mutate({ propertyId: l.id, save: !isSaved });
  }

  function openAdvisor() {
    if (!user) { router.push('/auth/sign-in'); return; }
    router.push({ pathname: '/advisor/[id]', params: { id: l.id } });
  }

  const openPdf = () => {
    if (l.noticePdfUrl) router.push({ pathname: '/pdf', params: { id: l.routeKey } });
  };
  // Scraped data, not verified as the bank's own site: name the real host instead of asserting it is the bank's.
  const noticeHost = l.noticePdfUrl ? /^https?:\/\/([^/?#]+)/i.exec(l.noticePdfUrl)?.[1]?.toLowerCase() : null;
  const openMap = () => {
    if (mapQuery) void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`);
  };

  const countdown = countdownLabel(l.auctionDate);
  const emdCountdown = countdownLabel(l.emdLastDate);
  const possession = possessionLabel(l.possessionType);
  const facts = keyFacts(l);
  const checks = verificationChecks(l.verification);
  const drop = l.priceDropPercentage != null && l.priceDropPercentage > 0 ? Math.round(l.priceDropPercentage) : null;
  const previousPrice =
    l.previousReservePrice != null && l.reservePrice != null && l.previousReservePrice > l.reservePrice
      ? l.previousReservePrice
      : null;

  // The area text is often just the figure the chip above shows; then it is not shown again.
  const areaText = statedText(l.areaDescription);
  const areaDescription = restatesArea(areaText, l.areaSqft) ? null : areaText;
  const patta = statedText(l.pattaOrDoorNo);
  const pincode = statedText(l.pincode);
  const locationText = statedText(l.locationLine);
  const districtName = statedText(l.district);
  // The same Google Maps embed the website shows, with no API key. Staff's map pin wins; otherwise the
  // address (and pincode), which Google can only place roughly.
  const mapQuery = l.coords
    ? `${l.coords.latitude},${l.coords.longitude}`
    : [locationText, pincode && !locationText?.includes(pincode) ? pincode : null].filter(Boolean).join(', ');
  const stateName = statedText(l.state);
  // Zoom to match what is known: a pin, an address, or only the city.
  const cityOnly = !l.coords && !pincode && onlyCityKnown(l.locationLine, districtName, stateName);
  const mapZoom = l.coords ? 16 : cityOnly ? 11 : 14;
  // District, state and pincode get their own rows only when the address line does not already say them.
  const inAddress = (s: string | null) => !!s && !!locationText?.toLowerCase().includes(s.toLowerCase());
  const inspection = statedText(l.inspectionInfo);
  const description = statedText(l.description);
  const bank = statedText(l.bankName);
  const source = statedText(l.sourcePortal);
  const showDescription = !!description && !repeatsText(description, areaText) && !restatesArea(description, l.areaSqft);
  const branch = statedText(l.branchName);
  const boundaries = (['north', 'east', 'south', 'west'] as const).map((dir) => ({
    dir,
    value: statedText(l.boundaries?.[dir] ?? null),
  }));
  const hasBoundaries = boundaries.some((b) => b.value);
  const hasPropertyDetails = !!areaDescription || !!patta || l.surveyNumbers.length > 0 || hasBoundaries;

  return (
    <View style={styles.screen}>
      {/* Save and share sit in the navigation header, top right, next to the back arrow */}
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleSave}
                disabled={toggleSaved.isPending}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={!user ? 'Sign in to save' : isSaved ? 'Remove from saved' : 'Save property'}
                accessibilityState={{ selected: isSaved, disabled: toggleSaved.isPending }}
              >
                <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={22} />
              </Pressable>
              <Pressable
                onPress={handleShare}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Share property"
              >
                <Ionicons name="share-outline" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: barFrame.bottom + FLOATING_BAR_HEIGHT + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <StaleNotice source={data?.source} />

        <Gallery images={l.images} sample={l.samplePhotos} />

        {/* Title block */}
        <View style={styles.header}>
          <View style={styles.badges}>
            <TypeBadge bucket={l.typeBucket} />
            {possession && <Text style={styles.softPill}>{possession}</Text>}
          </View>
          <Text style={styles.title}>{l.title}</Text>
          {!!l.locationLine && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} style={styles.locationIcon} />
              <Text style={styles.location} numberOfLines={3}>{l.locationLine}</Text>
            </View>
          )}
          {facts.length > 0 && (
            <View style={styles.facts}>
              {facts.map((f) => (
                <View key={f.kind} style={styles.fact}>
                  <Ionicons name={FACT_ICONS[f.kind]} size={14} color={colors.primary} />
                  <Text style={styles.factText}>{f.label}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Price */}
        <Card>
          <Text style={styles.label}>Reserve price</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{money(l.reservePrice)}</Text>
            {drop != null && (
              <View style={styles.dropPill}>
                <Ionicons name="trending-down" size={14} color={colors.warningText} />
                <Text style={styles.dropText}>{drop}% lower</Text>
              </View>
            )}
          </View>
          {previousPrice != null && <Text style={styles.was}>Previously {formatINR(previousPrice)}</Text>}
          {(l.emdAmount != null || l.bidIncrement != null) && (
            <View style={styles.tiles}>
              {l.emdAmount != null && <StatTile label="EMD" value={money(l.emdAmount)} />}
              {l.bidIncrement != null && <StatTile label="Bid increment" value={money(l.bidIncrement)} />}
            </View>
          )}
        </Card>

        {/* Schedule: the heading names the auction date, so that row has no label of its own */}
        <Card title="Auction schedule" icon="calendar-outline">
          <ScheduleRow
            icon="hammer-outline"
            value={l.auctionDate ? formatDate(l.auctionDate, true) : NOT_STATED}
            note={countdown}
            large
          />
          {l.emdLastDate && (
            <ScheduleRow
              icon="wallet-outline"
              label="EMD deadline"
              value={formatDate(l.emdLastDate, true)}
              note={emdCountdown === 'Ended' ? 'Closed' : emdCountdown}
            />
          )}
          {inspection && <ScheduleRow icon="eye-outline" label="Inspection" value={inspection} />}
          <ScheduleRow
            icon="refresh-outline"
            label="Last confirmed with the bank"
            value={l.lastConfirmedAt ? formatDate(l.lastConfirmedAt) : NOT_STATED}
          />
        </Card>

        {/* Risks */}
        {l.riskDisclosures.length > 0 && (
          <Card title="Risk disclosures" icon="alert-circle-outline" tone="warning">
            {l.riskDisclosures.map((r, i) => (
              <View key={i} style={styles.riskRow}>
                <View style={styles.riskDot} />
                <Text style={styles.riskText}>{r}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Bank and its sale notice. The heading names the bank row; an unstated branch is left out. */}
        <Card title="Bank" icon="business-outline">
          <Text style={[styles.rowValue, !bank && styles.muted]}>{bank ?? NOT_STATED}</Text>
          {branch && <DetailRow label="Branch" value={branch} />}
          {source && !repeatsText(source, bank) && <DetailRow label="Source" value={source} />}
          {!l.noticePdfUrl && (
            <Text style={styles.rowLabel}>No link to the bank&apos;s notice. Ask the bank for it before you rely on these details.</Text>
          )}
          {l.noticePdfUrl && (
            <Pressable
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
              onPress={openPdf}
              accessibilityRole="link"
              accessibilityLabel="Open the bank's sale notice (PDF)"
            >
              <IconBadge icon="document-attach-outline" />
              <View style={styles.flex}>
                <Text style={styles.linkTitle}>Bank sale notice</Text>
                <Text style={styles.linkSub}>{noticeHost ? `PDF from ${noticeHost}` : 'PDF'}</Text>
              </View>
              <Ionicons name="open-outline" size={18} color={colors.primary} />
            </Pressable>
          )}
        </Card>

        {/* Location: the map, plus any district, state or pincode the address under the title leaves out */}
        <Card title="Location" icon="location-outline">
          {!mapQuery && <Text style={styles.locationText}>{NOT_STATED}</Text>}
          {!!mapQuery && (
            // A live preview only: tapping opens Google Maps, so the map never takes over the page scroll.
            <Pressable style={styles.mapPreview} onPress={openMap} accessibilityRole="link" accessibilityLabel="Open location in Maps">
              <View pointerEvents="none" style={styles.flex}>
                <WebView originWhitelist={['*']} source={{ html: mapEmbedHtml(mapQuery, mapZoom) }} style={styles.mapWeb} />
              </View>
            </Pressable>
          )}
          {!!mapQuery && !l.coords && (
            <Text style={styles.rowLabel}>
              {cityOnly
                ? 'Approximate area: we only have the city for this property.'
                : 'Approximate: placed from the address, not an exact pin.'}
            </Text>
          )}
          {districtName && !inAddress(districtName) && <DetailRow label="District" value={districtName} />}
          {stateName && !inAddress(stateName) && <DetailRow label="State" value={stateName} />}
          {pincode && !inAddress(pincode) && <DetailRow label="Pincode" value={pincode} />}
        </Card>

        {/* Property */}
        {hasPropertyDetails && (
          <Card title="Property" icon="map-outline">
            {areaDescription && <DetailRow label="Area" value={areaDescription} />}
            {patta && <DetailRow label="Patta / door no." value={patta} />}
            {l.surveyNumbers.length > 0 && <DetailRow label="Survey numbers" value={l.surveyNumbers.join(', ')} />}
            {hasBoundaries && (
              <View>
                <Text style={styles.rowLabel}>Boundaries</Text>
                <View style={styles.boundaryGrid}>
                  {boundaries.map(({ dir, value }) => (
                    <View key={dir} style={styles.boundaryCell}>
                      <Text style={styles.boundaryDir}>{titleCase(dir)}</Text>
                      <Text style={styles.boundaryValue}>{value ?? NOT_STATED}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </Card>
        )}

        {showDescription && description && (
          <Card title="About this property" icon="document-text-outline">
            <ExpandableText text={description} />
          </Card>
        )}

        {/* Verification */}
        {checks.length > 0 && (
          <Card title="Verification" icon="shield-checkmark-outline">
            {checks.map((c) => <CheckRow key={c.key} check={c} />)}
          </Card>
        )}

        {/* Statutory line (DESIGN.md section 8) */}
        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.noticeText}>
            {INDEPENDENCE_NOTICE} It does not conduct auctions or accept bids; bids go through the bank&apos;s own portal.
            Check the bank&apos;s original notice before you bid.
          </Text>
        </View>
      </ScrollView>

      {/* Action bar: the same floating pill as the tab bar, in the same spot */}
      <View style={[styles.bar, barFrame]}>
        <View style={styles.barPrice}>
          <Text style={styles.barLabel}>Reserve price</Text>
          <Text style={styles.barPriceText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {l.reservePrice != null ? formatINRCompact(l.reservePrice) : NOT_STATED}
          </Text>
        </View>
        <TouchableOpacity style={styles.barBtn} onPress={openAdvisor} activeOpacity={0.85} accessibilityRole="button">
          <Ionicons name="chatbubbles-outline" size={16} color={palettes.light.icon} keepColor />
          <Text style={styles.barBtnText}>Talk to an advisor</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/** Google only draws the embed inside an iframe (as the website does), so the WebView gets a page holding one. */
function mapEmbedHtml(query: string, zoom: number) {
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&amp;z=${zoom}&amp;output=embed`;
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,iframe{margin:0;border:0;width:100%;height:100%;overflow:hidden}</style></head><body><iframe src="${src}" referrerpolicy="no-referrer-when-downgrade"></iframe></body></html>`;
}

function Gallery({ images, sample }: { images: string[]; sample: boolean }) {
  const styles = useLegacyStyles(makeStyles);
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(windowWidth);
  const [index, setIndex] = useState(0);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const listRef = useRef<FlatList<string>>(null);
  const thumbsRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [dragging, setDragging] = useState(false);
  const reduceMotion = useReducedMotion();

  // Auto-advance. It restarts after every page change, so a manual swipe also gets the full delay.
  useEffect(() => {
    if (images.length < 2 || viewerAt !== null || dragging || reduceMotion) return;
    const timer = setTimeout(
      () => listRef.current?.scrollToIndex({ index: (index + 1) % images.length, animated: true }),
      AUTO_ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [index, images.length, viewerAt, dragging, reduceMotion]);

  // Keep the current photo's thumbnail centred in the strip.
  useEffect(() => {
    const x = index * (THUMB_W + THUMB_GAP) - (windowWidth - THUMB_W) / 2;
    thumbsRef.current?.scrollTo({ x: Math.max(0, x), animated: true });
  }, [index, windowWidth]);

  const goTo = (i: number, animated = true) => {
    listRef.current?.scrollToIndex({ index: i, animated });
    setIndex(i);
  };

  return (
    <View>
      <View style={styles.hero} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {images.length > 0 ? (
          <FlatList
            ref={listRef}
            data={images}
            keyExtractor={(uri, i) => `${i}-${uri}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={32}
            onScrollBeginDrag={() => setDragging(true)}
            onScrollEndDrag={() => setDragging(false)}
            onScroll={(e) => setIndex(pageIndex(e.nativeEvent.contentOffset.x, width, images.length))}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item, index: i }) => (
              // Tap a photo to see it full screen.
              <Pressable onPress={() => setViewerAt(i)} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${images.length}, open full screen`}>
                <Image
                  source={{ uri: item }}
                  style={{ width, height: HERO_HEIGHT }}
                  contentFit="cover"
                  transition={150}
                  recyclingKey={item}
                />
              </Pressable>
            )}
          />
        ) : (
          <PlaceholderImage size="full" />
        )}

        {sample && <SamplePhotoTag />}
        {images.length > 1 && (
          <Text style={styles.counter}>{index + 1} / {images.length}</Text>
        )}
      </View>

      {/* Every photo as a thumbnail, like the website; tapping one shows it above. */}
      {images.length > 1 && (
        <ScrollView ref={thumbsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {images.map((uri, i) => (
            <Pressable
              key={`${i}-${uri}`}
              onPress={() => goTo(i)}
              accessibilityRole="button"
              accessibilityLabel={`Show photo ${i + 1}`}
              accessibilityState={{ selected: i === index }}
            >
              <Image source={{ uri }} style={[styles.thumb, i === index && styles.thumbActive]} contentFit="cover" recyclingKey={`thumb-${uri}`} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {viewerAt !== null && (
        <PhotoViewer
          images={images}
          index={viewerAt}
          onClose={(page) => {
            setViewerAt(null);
            goTo(page, false);
          }}
        />
      )}
    </View>
  );
}

function Card({
  title, icon, tone = 'default', children,
}: { title?: string; icon?: IconName; tone?: 'default' | 'warning'; children: ReactNode }) {
  const styles = useLegacyStyles(makeStyles);
  const warning = tone === 'warning';
  return (
    <View style={[styles.card, warning && styles.cardWarning]}>
      {title && (
        <View style={styles.cardHead}>
          {icon && <IconBadge icon={icon} tone={tone} />}
          <Text style={[styles.cardTitle, warning && styles.cardTitleWarning]}>{title}</Text>
        </View>
      )}
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

// A plain icon, no tile behind it.
function IconBadge({ icon, tone = 'default' }: { icon: IconName; tone?: 'default' | 'warning' }) {
  const colors = useLegacyColors();
  return <Ionicons name={icon} size={20} color={tone === 'warning' ? colors.warningText : colors.primary} />;
}

function StatTile({ label, value }: { label: string; value: string }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </View>
  );
}

function ScheduleRow({ icon, label, value, note, large }: {
  icon: IconName; label?: string; value: string; note?: string | null; large?: boolean;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const past = note === 'Ended' || note === 'Closed';
  return (
    <View style={styles.scheduleRow}>
      <Ionicons name={icon} size={20} color={colors.textSecondary} />
      <View style={styles.flex}>
        {label && <Text style={styles.rowLabel}>{label}</Text>}
        <Text style={[styles.scheduleValue, large && styles.scheduleValueLarge, value === NOT_STATED && styles.muted]}>{value}</Text>
      </View>
      {note && <Text style={[styles.notePill, past && styles.notePillPast]}>{note}</Text>}
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, value === NOT_STATED && styles.muted]}>{value}</Text>
    </View>
  );
}

function CheckRow({ check }: { check: VerificationCheck }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.checkRow}>
      <Ionicons
        name={check.done ? 'checkmark-circle' : 'time-outline'}
        size={20}
        color={check.done ? colors.success : colors.warning}
      />
      <View style={styles.flex}>
        <Text style={styles.checkLabel}>{check.label}</Text>
        <Text style={styles.checkMeta}>
          {check.status}
          {check.reviewedAt ? ` · ${formatDate(check.reviewedAt)}` : ''}
        </Text>
      </View>
    </View>
  );
}

function ExpandableText({ text }: { text: string }) {
  const styles = useLegacyStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const long = text.length > 280;
  return (
    <View>
      <Text style={styles.bodyText} numberOfLines={long && !open ? 5 : undefined}>{text}</Text>
      {long && (
        <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button">
          <Text style={styles.more}>{open ? 'Show less' : 'Read more'}</Text>
        </Pressable>
      )}
    </View>
  );
}

function DetailSkeleton() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.screen} accessibilityLabel="Loading property" accessibilityRole="progressbar">
      <View style={[styles.hero, styles.skeletonHero]} />
      <View style={styles.header}>
        <View style={[styles.skeleton, { width: 96, height: 20 }]} />
        <View style={[styles.skeleton, { width: '85%', height: 28, marginTop: 14 }]} />
        <View style={[styles.skeleton, { width: '60%', height: 16, marginTop: 10 }]} />
      </View>
      <View style={[styles.card, styles.skeletonCard]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    </View>
  );
}

function ErrorState({ notFound, retrying, onRetry }: { notFound: boolean; retrying: boolean; onRetry(): void }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={[styles.screen, styles.center]}>
      <View style={styles.errorIcon}>
        <Ionicons name={notFound ? 'search-outline' : 'cloud-offline-outline'} size={28} color={colors.primary} />
      </View>
      <Text style={styles.errorTitle}>{notFound ? 'Property not found' : 'Could not load this property'}</Text>
      <Text style={styles.errorBody}>
        {notFound ? 'It may have been removed, or the link is wrong.' : 'Check your connection and try again.'}
      </Text>
      {!notFound && (
        <TouchableOpacity
          style={[styles.btn, styles.btnPrimary, styles.errorBtn, retrying && styles.disabled]}
          onPress={onRetry}
          disabled={retrying}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          {retrying ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.btnPrimaryText}>Try again</Text>}
        </TouchableOpacity>
      )}
      <Pressable onPress={goBack} hitSlop={8} accessibilityRole="button" style={styles.errorBack}>
        <Text style={styles.more}>Go back</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 8 },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  muted: { color: colors.textSecondary, fontFamily: fonts.sans },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },

  // Gallery
  // Edge to edge: no side margin or rounded corners on the main photo.
  hero: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceHover,
    minHeight: HERO_HEIGHT,
    justifyContent: 'center',
  },
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(26,38,59,0.7)',
    color: '#F7F8FA',
    fontSize: 12,
    fontFamily: fonts.sansSemi,
    fontVariant: ['tabular-nums'],
  },
  thumbs: { gap: THUMB_GAP, paddingHorizontal: H_PAD, paddingTop: 10 },
  thumb: { width: THUMB_W, height: 54, borderRadius: 8, borderWidth: 2, borderColor: 'transparent' },
  thumbActive: { borderColor: colors.primary },

  // Title block
  header: { paddingHorizontal: H_PAD, paddingTop: 16, paddingBottom: 4 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  softPill: {
    fontSize: 12,
    fontFamily: fonts.sansMedium,
    color: colors.textSecondary,
    backgroundColor: colors.surfaceHover,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 26,
    lineHeight: 32,
    color: colors.textPrimary,
    letterSpacing: -0.3,
    marginTop: 10,
  },
  locationRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  locationIcon: { marginTop: 2 },
  location: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
  },
  factText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.primary, fontVariant: ['tabular-nums'] },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },

  // Cards
  card: {
    marginHorizontal: H_PAD,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  cardWarning: { backgroundColor: colors.warningSoft },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  cardTitle: { fontFamily: fonts.serif, fontSize: 19, color: colors.textPrimary },
  cardTitleWarning: { color: colors.warningText },
  cardBody: { gap: 14 },

  // Price
  label: { fontSize: 12, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: -8 },
  price: { fontFamily: fonts.sansBold, fontSize: 24, color: colors.textPrimary, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  dropPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.warningSoft,
  },
  dropText: { fontSize: 12, fontFamily: fonts.sansSemi, color: colors.warningText },
  was: {
    fontSize: 13,
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
    marginTop: -10,
  },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceSubtle, gap: 4 },
  tileValue: { fontSize: 16, fontFamily: fonts.sansSemi, color: colors.textPrimary, fontVariant: ['tabular-nums'] },

  // Rows
  rowLabel: { fontSize: 12, fontFamily: fonts.sansMedium, color: colors.textSecondary, marginBottom: 3 },
  rowValue: { fontSize: 15, lineHeight: 21, color: colors.textPrimary, fontFamily: fonts.sans },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scheduleValue: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  // The auction date is the one date buyers plan around, so it stands out from the others.
  scheduleValueLarge: { fontSize: 19, fontFamily: fonts.sansBold },
  notePill: {
    fontSize: 12,
    fontFamily: fonts.sansSemi,
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  notePillPast: { color: colors.textSecondary, backgroundColor: colors.surfaceHover },
  boundaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  boundaryCell: { flexGrow: 1, flexBasis: '45%', padding: 10, borderRadius: 10, backgroundColor: colors.surfaceSubtle },
  boundaryDir: { fontSize: 12, fontFamily: fonts.sansSemi, color: colors.textSecondary },
  boundaryValue: { fontSize: 14, lineHeight: 19, color: colors.textPrimary, marginTop: 2 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceSubtle,
  },
  linkTitle: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  linkSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkLabel: { fontSize: 15, fontFamily: fonts.sansMedium, color: colors.textPrimary },
  checkMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 1, fontVariant: ['tabular-nums'] },
  riskRow: { flexDirection: 'row', gap: 10 },
  riskDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.warning, marginTop: 8 },
  riskText: { flex: 1, fontSize: 14, lineHeight: 21, color: colors.warningText },
  bodyText: { fontSize: 15, lineHeight: 23, color: colors.textPrimary, fontFamily: fonts.sans },
  more: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.primary, marginTop: 6 },
  notice: { flexDirection: 'row', gap: 8, marginHorizontal: H_PAD + 4, marginTop: 20 },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.textSecondary },

  // Action bar
  bar: {
    position: 'absolute',
    height: FLOATING_BAR_HEIGHT,
    borderRadius: FLOATING_BAR_RADIUS,
    padding: FLOATING_BAR_INSET,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandDeep,
  },
  barPrice: { flex: 1, minWidth: 0, paddingLeft: 15, paddingRight: 8 },
  barLabel: { fontSize: 11, fontFamily: fonts.sansMedium, color: colors.navInactive },
  barPriceText: { fontSize: 16, fontFamily: fonts.sansBold, color: colors.onBrandDeep, fontVariant: ['tabular-nums'] },
  barBtn: {
    height: '100%',
    borderRadius: FLOATING_BAR_RADIUS - FLOATING_BAR_INSET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    backgroundColor: colors.accent,
  },
  barBtnText: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.onAccent },
  locationText: { fontSize: 14, lineHeight: 21, fontFamily: fonts.sans, color: colors.textPrimary },
  mapPreview: { height: 200, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceHover },
  mapWeb: { flex: 1, backgroundColor: 'transparent' },
  btn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { fontSize: 16, fontFamily: fonts.sansSemi, color: colors.onPrimary },

  // Loading and error
  skeletonHero: { height: HERO_HEIGHT },
  skeleton: { borderRadius: 8, backgroundColor: colors.surfaceHover },
  skeletonCard: { height: 140, alignItems: 'center', justifyContent: 'center' },
  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
    marginBottom: 16,
  },
  errorTitle: { fontFamily: fonts.serif, fontSize: 24, color: colors.textPrimary, textAlign: 'center' },
  errorBody: { fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  errorBtn: { flex: 0, alignSelf: 'stretch', marginTop: 24 },
  errorBack: { marginTop: 12 },
});
