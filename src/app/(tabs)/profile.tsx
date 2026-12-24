// Profile screen: avatar header, Saved and Requests tiles that open each list, buying criteria,
// the advisory desk, and settings-style rows.
// (The website-style Account Overview layout is saved in docs/website-layout-reference/.)
import { Ionicons } from '@/components/Ionicons';
import { palettes } from '@/theme';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatusBarScrim } from '@/components/StatusBarScrim';
import { ThemeToggle } from '@/components/ThemeToggle';
import { flags } from '@/lib/flags';
import { useMyLeads, useSiteSettings, useWatchlistIds } from '@/hooks/queries';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { assetTypeLabel, buyerProfile } from '@/lib/display';
import { isPhoneVerified } from '@/lib/phoneOtp';
import { telHref, whatsappHref } from '@/lib/siteSettings';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';

export default function ProfileScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { user, profile: meta, signOut, deleteAccount, initializing } = useAuth();
  const profile = buyerProfile(meta);
  const [deleting, setDeleting] = useState(false);
  const { data: savedIds } = useWatchlistIds();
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
          {/* Scrolls with the page: pinned, it covered the values passing under it. */}
          {flags.themeToggle && <ThemeToggle style={[styles.themeToggle, { top: insets.top + 10 }]} />}
        </ScrollView>
        <StatusBarScrim />
      </View>
    );
  }

  function confirmDelete() {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your profile, saved properties and viewing history, and removes your name and contact details from your advisor requests. '
        + "If you signed a service agreement, we keep it and its request as a legal record. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            deleteAccount()
              .then(() => Alert.alert('Account deleted', 'Your account and personal data have been deleted.'))
              .catch((e: unknown) =>
                Alert.alert("Couldn't delete your account", e instanceof Error && e.message ? e.message : 'Please try again.'),
              )
              .finally(() => setDeleting(false));
          },
        },
      ],
    );
  }

  const initial = (profile.name?.[0] ?? user.email?.[0] ?? '?').toUpperCase();
  const complete = profile.complete;
  // A count that is still loading or failed to load shows a dash, never a made-up 0.
  const tiles = [
    { href: '/(tabs)/saved', label: 'Saved', icon: 'heart-outline', count: savedIds?.length },
    { href: '/requests', label: 'Requests', icon: 'chatbubbles-outline', count: leads?.length },
  ] as const;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, scrollPad]}>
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
          <TouchableOpacity style={styles.editPill} onPress={() => router.push('/edit-profile')} accessibilityRole="button">
            <Ionicons name="create-outline" size={15} color={colors.primary} />
            <Text style={styles.editPillText}>Edit profile</Text>
          </TouchableOpacity>
        </View>

        {/* Saved / Requests */}
        <View style={styles.tiles}>
          {tiles.map((t) => (
            <TouchableOpacity
              key={t.href}
              style={styles.tile}
              onPress={() => router.push(t.href)}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Ionicons name={t.icon} size={20} color={colors.textSecondary} />
              <Text style={styles.tileCount}>{t.count ?? '—'}</Text>
              <Text style={styles.tileLabel}>{t.label}</Text>
            </TouchableOpacity>
          ))}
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
          <MenuRow
            icon="trash-outline"
            label={deleting ? 'Deleting account…' : 'Delete account'}
            onPress={() => { if (!deleting) confirmDelete(); }}
            danger
          />
        </View>
        {/* Scrolls with the page: pinned, it covered the values passing under it. */}
        {flags.themeToggle && <ThemeToggle style={[styles.themeToggle, { top: insets.top + 10 }]} />}
      </ScrollView>
      <StatusBarScrim />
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
            <Ionicons name="call" size={17} color={palettes.light.icon} keepColor />
            <Text style={styles.deskCallText}>Call</Text>
          </TouchableOpacity>
        )}
        {!!wa && (
          <TouchableOpacity style={styles.deskWa} onPress={() => void Linking.openURL(wa)} activeOpacity={0.85} accessibilityRole="button">
            <Ionicons name="logo-whatsapp" size={17} color={colors.onBrandDeep} keepColor />
            <Text style={styles.deskWaText}>WhatsApp</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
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

  guestButtons: { gap: 10, marginTop: 18 },
  primaryBtn: { height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.onPrimary },
  softBtn: { height: 48, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  softBtnText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.primary },

  tiles: { flexDirection: 'row', gap: 10, marginTop: 20 },
  tile: { ...cardSurface(colors), flex: 1, alignItems: 'center', gap: 2, paddingVertical: 14 },
  tileCount: { fontFamily: fonts.serif, fontSize: 22, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 12, fontFamily: fonts.sansMedium, color: colors.textSecondary },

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
});
