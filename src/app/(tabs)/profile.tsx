// Profile screen: avatar header, tappable Saved / Recent / Requests tiles, buying criteria,
// the advisory desk, and settings-style rows.
// (The website-style Account Overview layout is saved in docs/website-layout-reference/.)
import { Ionicons } from '@/components/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuctionPill } from '@/components/AuctionPill';
import { LocationMapPreview } from '@/components/LocationMapPreview';
import { StatusBarScrim } from '@/components/StatusBarScrim';
import { ThemeToggle } from '@/components/ThemeToggle';
import { flags } from '@/lib/flags';
import {
  useAuctionsByIds, useMyLeads, useRecentlyViewedIds, useSiteSettings,
  useToggleSaved, useWatchlistIds,
} from '@/hooks/queries';
import { type Coords, useCurrentPlace } from '@/hooks/useCurrentPlace';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { assetTypeLabel, buyerProfile } from '@/lib/display';
import { formatDate, formatINRCompact, titleCase } from '@/lib/format';
import type { Listing } from '@/lib/listing';
import { parseIndianMobile, parsePhone } from '@/lib/phone';
import { isPhoneVerified, otpErrorMessage } from '@/lib/phoneOtp';
import { locationFailureMessage, PLACE_MAX } from '@/lib/place';
import { supabase } from '@/lib/supabase';
import { telHref, whatsappHref } from '@/lib/siteSettings';
import { fonts } from '@/lib/typography';
import type { ProfileMetadata } from '@/providers/AuthProvider';
import { useAuth } from '@/providers/AuthProvider';

type Tab = 'watchlist' | 'recent' | 'requests';

const TAB_TITLE: Record<Tab, string> = {
  watchlist: 'Saved properties',
  recent: 'Recently viewed',
  requests: 'Advisor requests',
};

const leadTones = (colors: LegacyColors): Record<string, { bg: string; fg: string }> => ({
  REQUEST_RECEIVED: { bg: colors.primaryLight, fg: colors.primary },
  CONTACTED: { bg: colors.warningSoft, fg: colors.warningText },
  IN_PROGRESS: { bg: colors.primaryLight, fg: colors.primary },
  CLOSED: { bg: colors.successSoft, fg: colors.successText },
});

const openProperty = (l: Listing) => router.push({ pathname: '/property/[id]', params: { id: l.routeKey } });

export default function ProfileScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { user, profile: meta, updateProfile, signOut, initializing } = useAuth();
  const profile = buyerProfile(meta);
  const [tab, setTab] = useState<Tab>('watchlist');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const { detect, detecting } = useCurrentPlace();
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const { data: savedIds } = useWatchlistIds();
  const { data: recentIds } = useRecentlyViewedIds();
  const { data: leads } = useMyLeads();

  const scrollPad = { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 };

  if (initializing) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  if (!user) {
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={[styles.content, scrollPad]}>
          <View style={styles.hero}>
            <View style={[styles.ring, { borderColor: colors.primaryLight }]}>
              <View style={[styles.avatar, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="person" size={36} color={colors.primary} />
              </View>
            </View>
            <Text style={styles.name}>Welcome to SKANDX</Text>
            <Text style={styles.sub}>Sign in to save properties, track auctions and talk to an advisor.</Text>
          </View>
          <View style={styles.guestButtons}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push('/auth/sign-in')} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>Sign in</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.softBtn} onPress={() => router.push('/auth/sign-up')} activeOpacity={0.85}>
              <Text style={styles.softBtnText}>Create account</Text>
            </TouchableOpacity>
          </View>
          <AdvisoryDeskCard />
          <View style={[styles.card, styles.menu]}>
            <MenuRow icon="information-circle-outline" label="About SKANDX" onPress={() => router.push('/about')} />
          </View>
        </ScrollView>
        <StatusBarScrim />
        {flags.themeToggle && <ThemeToggle style={[styles.themeToggle, { top: insets.top + 10 }]} />}
      </View>
    );
  }

  async function saveProfile() {
    setProfileError(null);
    if (phone.trim()) {
      const parsed = parsePhone(phone);
      if (!parsed.valid) { setProfileError(parsed.error ?? 'Invalid phone.'); return; }
    }
    setSaving(true);
    try {
      // The website reads `name`, older app builds `full_name`: keep both in step.
      const fullName = name.trim() || undefined;
      // An empty location removes it (null), so the web app stops showing the old city.
      const update: ProfileMetadata = { name: fullName, full_name: fullName, phone: phone.trim() || undefined, city: city.trim() || null };
      await updateProfile(update);
      setEditing(false);
    } catch (e: any) {
      setProfileError(e.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  const parsedPhone = parseIndianMobile(phone);
  const phoneVerified = parsedPhone.valid && isPhoneVerified(user, parsedPhone.e164);

  // Supabase texts a code to the new number; verifying it confirms the number on the account.
  async function sendOtp() {
    if (!parsedPhone.valid) { setOtpError(parsedPhone.error ?? 'Enter a valid mobile number.'); return; }
    setOtpBusy(true);
    setOtpError(null);
    const { error } = await supabase.auth.updateUser({ phone: parsedPhone.e164 });
    setOtpBusy(false);
    if (error) setOtpError(otpErrorMessage(error));
    else { setOtpSent(true); setCode(''); }
  }

  async function verifyCode() {
    setOtpBusy(true);
    setOtpError(null);
    const { error } = await supabase.auth.verifyOtp({ phone: parsedPhone.e164, token: code, type: 'phone_change' });
    if (!error) {
      // Keep the profile number (read by the web app) in step with the verified one.
      await updateProfile({ phone: parsedPhone.e164 }).catch(() => undefined);
      setPhone(parsedPhone.e164);
      setOtpSent(false);
    }
    setOtpBusy(false);
    if (error) setOtpError(otpErrorMessage(error));
  }

  async function fillFromLocation() {
    setLocationNote(null);
    const result = await detect();
    if ('failure' in result) { setLocationNote(locationFailureMessage(result.failure)); return; }
    setCity(result.place);
    setCoords(result.coords);
  }

  const initial = (profile.name?.[0] ?? user.email?.[0] ?? '?').toUpperCase();
  const complete = profile.complete;
  const tiles: { tab: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; count: number }[] = [
    { tab: 'watchlist', label: 'Saved', icon: 'heart-outline', count: savedIds?.length ?? 0 },
    { tab: 'recent', label: 'Recent', icon: 'time-outline', count: recentIds?.length ?? 0 },
    { tab: 'requests', label: 'Requests', icon: 'chatbubbles-outline', count: leads?.length ?? 0 },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, scrollPad]} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.hero}>
          <View style={[styles.ring, { borderColor: complete ? colors.success : colors.accent }]}>
            <View style={styles.avatar}>
              {profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </View>
          </View>
          <Text style={styles.name} numberOfLines={1}>{profile.name ?? 'Add your name'}</Text>
          <Text style={styles.sub} numberOfLines={1}>{user.email}</Text>
          <View style={[styles.pill, { backgroundColor: complete ? colors.successSoft : colors.warningSoft }]}>
            <Ionicons
              name={complete ? 'checkmark-circle' : 'alert-circle-outline'}
              size={14}
              color={complete ? colors.successText : colors.warningText}
            />
            <Text style={[styles.pillText, { color: complete ? colors.successText : colors.warningText }]}>
              {complete ? 'Verified bidder' : 'Add phone and city to finish your profile'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.editPill}
            onPress={() => {
              setName(profile.name ?? '');
              setPhone(profile.phone ?? '');
              setCity(profile.city ?? '');
              setCoords(null);
              setLocationNote(null);
              setOtpSent(false);
              setCode('');
              setOtpError(null);
              setProfileError(null);
              setEditing(!editing);
            }}
            accessibilityRole="button"
          >
            <Ionicons name={editing ? 'close' : 'create-outline'} size={15} color={colors.primary} />
            <Text style={styles.editPillText}>{editing ? 'Cancel' : 'Edit profile'}</Text>
          </TouchableOpacity>
        </View>

        {editing && (
          <View style={[styles.card, styles.editForm]}>
            {profileError && <Text style={styles.formError}>{profileError}</Text>}
            <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textTertiary} value={name} onChangeText={setName} />

            {/* Phone, with SMS verification */}
            <View style={styles.fieldRow}>
              <TextInput
                style={[styles.input, styles.grow]}
                placeholder="Mobile number"
                placeholderTextColor={colors.textTertiary}
                value={phone}
                onChangeText={(t) => { setPhone(t); setOtpSent(false); setCode(''); setOtpError(null); }}
                keyboardType="phone-pad"
                autoComplete="tel"
              />
              {phoneVerified ? (
                <View style={styles.verified}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              ) : (
                <TouchableOpacity style={[styles.smallBtn, otpBusy && styles.dim]} onPress={sendOtp} disabled={otpBusy} accessibilityRole="button">
                  <Text style={styles.smallBtnText}>{otpSent ? 'Resend' : 'Get OTP'}</Text>
                </TouchableOpacity>
              )}
            </View>
            {otpSent && !phoneVerified && (
              <View style={styles.fieldRow}>
                <TextInput
                  style={[styles.input, styles.grow]}
                  placeholder="6-digit code"
                  placeholderTextColor={colors.textTertiary}
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                  maxLength={6}
                />
                <TouchableOpacity
                  style={[styles.smallBtn, (otpBusy || code.length !== 6) && styles.dim]}
                  onPress={verifyCode}
                  disabled={otpBusy || code.length !== 6}
                  accessibilityRole="button"
                >
                  {otpBusy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.smallBtnText}>Verify</Text>}
                </TouchableOpacity>
              </View>
            )}
            {otpError && <Text style={styles.formError}>{otpError}</Text>}

            {/* Preferred location, typed or from the current position */}
            <TextInput
              style={styles.input}
              placeholder="Preferred location (city or district)"
              placeholderTextColor={colors.textTertiary}
              value={city}
              onChangeText={setCity}
              maxLength={PLACE_MAX}
            />
            <TouchableOpacity style={styles.locate} onPress={fillFromLocation} disabled={detecting} accessibilityRole="button">
              {detecting ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="locate-outline" size={16} color={colors.primary} />}
              <Text style={styles.locateText}>{detecting ? 'Finding your location…' : 'Use current location'}</Text>
            </TouchableOpacity>
            {locationNote && <Text style={styles.note}>{locationNote}</Text>}
            {coords && <LocationMapPreview coords={coords} title={city || undefined} />}

            <TouchableOpacity style={[styles.primaryBtn, saving && { opacity: 0.6 }]} onPress={saveProfile} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryBtnText}>Save Profile</Text>}
            </TouchableOpacity>
          </View>
        )}

        {/* Saved / Recent / Requests */}
        <View style={styles.tiles}>
          {tiles.map((t) => {
            const on = tab === t.tab;
            return (
              <TouchableOpacity
                key={t.tab}
                style={[styles.tile, on && styles.tileOn]}
                onPress={() => setTab(t.tab)}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
              >
                <Ionicons name={t.icon} size={20} color={on ? colors.primary : colors.textSecondary} />
                <Text style={[styles.tileCount, on && styles.tileCountOn]}>{t.count}</Text>
                <Text style={[styles.tileLabel, on && styles.tileLabelOn]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Buying criteria */}
        <Text style={styles.heading}>Buying criteria</Text>
        <View style={[styles.card, styles.menu]}>
          <Criterion icon="location-outline" label="Location" value={profile.city ?? 'Not set'} />
          <Criterion icon="business-outline" label="Asset type" value={assetTypeLabel(profile.assetType)} />
          <Criterion icon="cash-outline" label="Budget" value={profile.budget ?? 'Not set'} />
          {!!profile.phone && (
            <Criterion
              icon="call-outline"
              label="Phone"
              value={isPhoneVerified(user, profile.phone) ? `${profile.phone} · Verified` : profile.phone}
            />
          )}
        </View>

        <AdvisoryDeskCard />

        {/* Selected list */}
        <Text style={styles.heading}>{TAB_TITLE[tab]}</Text>
        <View style={[styles.card, styles.listCard]}>
          {tab === 'watchlist' && <WatchlistTab />}
          {tab === 'recent' && <RecentTab />}
          {tab === 'requests' && <RequestsTab />}
        </View>

        {/* Settings-style rows */}
        <View style={[styles.card, styles.menu, { marginTop: 24 }]}>
          <MenuRow icon="information-circle-outline" label="About SKANDX" onPress={() => router.push('/about')} />
          <MenuRow
            icon="log-out-outline"
            label="Log out"
            onPress={() =>
              signOut().catch(() =>
                Alert.alert('Signed out on this phone', "We couldn't reach the server, so your other devices may still be signed in."),
              )
            }
            danger
          />
        </View>
      </ScrollView>
      <StatusBarScrim />
      {flags.themeToggle && <ThemeToggle style={[styles.themeToggle, { top: insets.top + 10 }]} />}
    </View>
  );
}

function Criterion({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.criterion}>
      <View style={styles.criterionIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.criterionLabel}>{label}</Text>
      <Text style={styles.criterionValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function MenuRow({ icon, label, onPress, danger = false }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress(): void;
  danger?: boolean;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const tint = danger ? colors.error : colors.textPrimary;
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.7} accessibilityRole="button">
      <Ionicons name={icon} size={20} color={danger ? colors.error : colors.textSecondary} />
      <Text style={[styles.menuLabel, { color: tint }]}>{label}</Text>
      {!danger && <Ionicons name="chevron-forward" size={18} color={colors.textDisabled} />}
    </TouchableOpacity>
  );
}

/** The website's navy "Advisory desk online" card: call the hotline or open WhatsApp. */
function AdvisoryDeskCard() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { contact } = useSiteSettings();
  const tel = telHref(contact);
  const wa = whatsappHref(contact);

  return (
    <View style={styles.desk}>
      <View style={styles.deskOnline}>
        <View style={styles.onlineDot} />
        <Text style={styles.deskOnlineText}>Advisory desk online</Text>
      </View>
      <Text style={styles.deskTitle}>Need a second look before you bid?</Text>
      <Text style={styles.deskBody}>Title checks, site inspections and EMD scheduling with our legal desk.</Text>
      <View style={styles.deskButtons}>
        {!!tel && (
          <TouchableOpacity
            style={[styles.deskCall, !wa && { flex: 1 }]}
            onPress={() => void Linking.openURL(tel)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Call ${contact.hotline_display}`}
          >
            <Ionicons name="call" size={17} color={colors.onAccent} />
            <Text style={styles.deskCallText}>Call</Text>
          </TouchableOpacity>
        )}
        {!!wa && (
          <TouchableOpacity style={styles.deskWa} onPress={() => void Linking.openURL(wa)} activeOpacity={0.85} accessibilityRole="button">
            <Ionicons name="logo-whatsapp" size={17} color={colors.onBrandDeep} />
            <Text style={styles.deskWaText}>WhatsApp</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

function WatchRow({ listing, trailing }: { listing: Listing; trailing?: ReactNode }) {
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

function WatchlistTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: ids, isLoading } = useWatchlistIds();
  const { data: listings, isLoading: loadingListings } = useAuctionsByIds(ids ?? []);
  const toggleSaved = useToggleSaved();

  if (isLoading || loadingListings) return <ActivityIndicator color={colors.primary} style={styles.loading} />;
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

function RecentTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: ids, isLoading } = useRecentlyViewedIds();
  const { data: listings, isLoading: loadingListings } = useAuctionsByIds(ids ?? []);

  if (isLoading || loadingListings) return <ActivityIndicator color={colors.primary} style={styles.loading} />;
  if (!ids?.length) return <Empty text="No recently viewed properties." />;

  return <View>{(listings ?? []).map((l) => <WatchRow key={l.id} listing={l} />)}</View>;
}

function RequestsTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: leads, isLoading } = useMyLeads();

  if (isLoading) return <ActivityIndicator color={colors.primary} style={styles.loading} />;
  if (!leads?.length) return <Empty text="No advisor requests yet. Tap Contact on a listing to ask our desk." />;

  return (
    <View>
      {leads.map((lead) => {
        const tone = leadTones(colors)[lead.status] ?? { bg: colors.neutralSoft, fg: colors.neutralText };
        return (
          <View key={lead.id} style={styles.leadRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>{lead.propertyTitle ?? lead.propertyId}</Text>
              <Text style={styles.rowSub}>{titleCase(lead.inquiryType)}  ·  {formatDate(lead.createdAt)}</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
              <Text style={[styles.statusText, { color: tone.fg }]}>{titleCase(lead.status)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Empty({ text }: { text: string }) {
  const styles = useLegacyStyles(makeStyles);
  return <Text style={styles.empty}>{text}</Text>;
}

const cardSurface = (colors: LegacyColors) =>
  ({
  backgroundColor: colors.surface,
  borderRadius: 16,
  }) as const;

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  // Fixed in the top-right corner, outside the scroll view; the avatar header is centred.
  themeToggle: { position: 'absolute', right: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  content: { paddingHorizontal: 16 },
  card: cardSurface(colors),

  hero: { alignItems: 'center', gap: 6, paddingBottom: 6 },
  ring: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  avatar: { width: 86, height: 86, borderRadius: 43, overflow: 'hidden', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { fontSize: 34, fontFamily: fonts.serif, color: colors.onPrimary },
  name: { fontFamily: fonts.serif, fontSize: 25, color: colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: 14, lineHeight: 20, fontFamily: fonts.sans, color: colors.textSecondary, textAlign: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 2 },
  pillText: { fontSize: 12, fontFamily: fonts.sansMedium },
  editPill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.primaryLight, marginTop: 8 },
  editPillText: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.primary },

  editForm: { padding: 14, gap: 10, marginTop: 14 },
  formError: { color: colors.error, fontSize: 13 },
  input: { height: 46, borderRadius: 10, paddingHorizontal: 14, fontSize: 14, fontFamily: fonts.sans, color: colors.textPrimary, backgroundColor: colors.surfaceSubtle },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  dim: { opacity: 0.5 },
  smallBtn: { height: 46, minWidth: 88, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.primary },
  verified: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, borderRadius: 10, backgroundColor: colors.successSoft },
  verifiedText: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.successText },
  locate: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  locateText: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.primary },
  note: { fontSize: 13, color: colors.textSecondary },

  guestButtons: { gap: 10, marginTop: 18 },
  primaryBtn: { height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.onPrimary },
  softBtn: { height: 48, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  softBtnText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.primary },

  tiles: { flexDirection: 'row', gap: 10, marginTop: 20 },
  tile: { ...cardSurface(colors), flex: 1, alignItems: 'center', gap: 2, paddingVertical: 14 },
  tileOn: { backgroundColor: colors.primaryLight },
  tileCount: { fontFamily: fonts.serif, fontSize: 22, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  tileCountOn: { color: colors.primary },
  tileLabel: { fontSize: 12, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  tileLabelOn: { color: colors.primary },

  heading: { fontFamily: fonts.serif, fontSize: 19, color: colors.textPrimary, marginTop: 24, marginBottom: 10, paddingHorizontal: 4 },
  menu: { paddingHorizontal: 14, paddingVertical: 4 },
  criterion: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  criterionIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  criterionLabel: { fontSize: 14, fontFamily: fonts.sans, color: colors.textSecondary },
  criterionValue: { flex: 1, textAlign: 'right', fontSize: 14, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: fonts.sansMedium },

  // Same deep navy as the bottom nav bar.
  desk: { marginTop: 24, padding: 18, gap: 8, borderRadius: 16, backgroundColor: colors.brandDeep },
  deskOnline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.online },
  deskOnlineText: { fontSize: 12, fontFamily: fonts.sansMedium, color: colors.onBrandDeep },
  deskTitle: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 25, color: colors.onBrandDeep },
  deskBody: { fontSize: 13, lineHeight: 19, fontFamily: fonts.sans, color: colors.onBrandDeep },
  deskButtons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  deskCall: { flex: 1, height: 46, borderRadius: 12, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deskCallText: { fontSize: 15, fontFamily: fonts.sansBold, color: colors.onAccent },
  deskWa: { flex: 1, height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.onPrimaryLine, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deskWaText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.onBrandDeep },

  listCard: { paddingHorizontal: 14, paddingVertical: 4 },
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
  leadRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
