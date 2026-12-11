// Profile screen: account details, watchlist, recently viewed, my requests.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeToggle } from '@/components/ThemeToggle';
import { flags } from '@/lib/flags';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { formatDate, formatINRCompact, titleCase } from '@/lib/format';
import { parseIndianMobile } from '@/lib/phone';
import { locationFailureMessage, PLACE_MAX } from '@/lib/place';
import {
  useAuctionsByIds, useMyLeads, useRecentlyViewedIds,
  useToggleSaved, useWatchlistIds,
} from '@/hooks/queries';
import { CURRENT_PLACE_SUPPORTED, useCurrentPlace } from '@/hooks/useCurrentPlace';
import type { ProfileMetadata } from '@/providers/AuthProvider';
import { useAuth } from '@/providers/AuthProvider';

type Tab = 'watchlist' | 'recent' | 'requests';

export default function ProfileScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { user, profile, updateProfile, signOut, initializing } = useAuth();
  const [tab, setTab] = useState<Tab>('watchlist');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.full_name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [locationError, setLocationError] = useState<{ message: string; settings: boolean } | null>(null);
  const { detect, detecting } = useCurrentPlace();
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  if (initializing) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {flags.themeToggle ? <ThemeToggle style={styles.themeToggle} /> : null}
        <View style={styles.guestBox}>
          <Text style={styles.guestTitle}>Not signed in</Text>
          <Text style={styles.guestText}>Sign in to view your watchlist and advisor requests.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.push('/auth/sign-in')}><Text style={styles.btnText}>Sign in</Text></TouchableOpacity>
          <TouchableOpacity style={[styles.btn, styles.btnSecondary, { marginTop: 10 }]} onPress={() => router.push('/auth/sign-up')}><Text style={[styles.btnText, { color: colors.textPrimary }]}>Create account</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  async function saveProfile() {
    setProfileError(null);
    let phoneValue: string | undefined;
    if (phone.trim()) {
      const parsed = parseIndianMobile(phone);
      if (!parsed.valid) { setProfileError(parsed.error ?? 'Invalid phone.'); return; }
      phoneValue = parsed.e164; // saved as +91XXXXXXXXXX
    }
    setSaving(true);
    try {
      // city: null removes a cleared location (Supabase merges metadata and drops null keys).
      const update: ProfileMetadata = {
        full_name: name.trim() || undefined,
        phone: phoneValue,
        city: city.trim() || null,
      };
      await updateProfile(update);
      setEditing(false);
    } catch (e: any) {
      setProfileError(e.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function fillCurrentLocation() {
    setLocationError(null);
    const res = await detect();
    if ('place' in res) setCity(res.place);
    else setLocationError({ message: locationFailureMessage(res.failure), settings: res.failure === 'blocked' });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
        {flags.themeToggle ? <ThemeToggle style={styles.themeToggle} /> : null}
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Account section */}
        <View style={styles.accountCard}>
          <View style={styles.accountHeader}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(profile.full_name?.[0] ?? user.email?.[0] ?? '?').toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{profile.full_name ?? 'No name'}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              {profile.city ? <Text style={styles.userEmail}>{profile.city}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => { setName(profile.full_name ?? ''); setPhone(profile.phone ?? ''); setCity(profile.city ?? ''); setLocationError(null); setEditing(!editing); }}>
              <Text style={styles.editLink}>{editing ? 'Cancel' : 'Edit'}</Text>
            </TouchableOpacity>
          </View>

          {editing && (
            <View style={styles.editForm}>
              {profileError && <Text style={styles.formError}>{profileError}</Text>}
              <TextInput style={styles.input} placeholder="Full name" value={name} onChangeText={setName} />
              <TextInput style={styles.input} placeholder="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={18} />
              <TextInput style={styles.input} placeholder="Preferred location (city or district)" value={city} onChangeText={setCity} autoCapitalize="words" maxLength={PLACE_MAX} />
              {CURRENT_PLACE_SUPPORTED && (
                <TouchableOpacity style={styles.locateBtn} onPress={fillCurrentLocation} disabled={detecting} accessibilityRole="button">
                  {detecting
                    ? <ActivityIndicator size="small" color={colors.primary} />
                    : <Ionicons name="locate-outline" size={16} color={colors.primary} />}
                  <Text style={styles.locateText}>{detecting ? 'Finding your location…' : 'Use current location'}</Text>
                </TouchableOpacity>
              )}
              {locationError && (
                <View>
                  <Text style={styles.formError}>{locationError.message}</Text>
                  {locationError.settings && (
                    <TouchableOpacity onPress={() => Linking.openSettings()} accessibilityRole="link">
                      <Text style={styles.locateText}>Open Settings</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              <TouchableOpacity style={[styles.btn, saving && { opacity: 0.6 }]} onPress={saveProfile} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {(['watchlist', 'recent', 'requests'] as Tab[]).map((t) => (
            <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabBtnActive]} onPress={() => setTab(t)}>
              <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>
                {t === 'watchlist' ? 'Saved' : t === 'recent' ? 'Recent' : 'Requests'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'watchlist' && <WatchlistTab />}
        {tab === 'recent' && <RecentTab />}
        {tab === 'requests' && <RequestsTab />}

        <TouchableOpacity style={styles.aboutBtn} onPress={() => router.push('/about')}>
          <Text style={styles.aboutText}>About SKANDX</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutBtn} onPress={() => signOut()}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function WatchlistTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: ids, isLoading } = useWatchlistIds();
  const { data: listings, isLoading: loadingListings } = useAuctionsByIds(ids ?? []);
  const toggleSaved = useToggleSaved();

  if (isLoading || loadingListings) return <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />;
  if (!ids?.length) return <Text style={styles.emptyTab}>No saved properties yet.</Text>;

  return (
    <View>
      {(listings ?? []).map((l) => (
        <TouchableOpacity key={l.id} style={styles.listRow} onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.routeKey } })}>
          <View style={{ flex: 1 }}>
            <Text style={styles.listRowTitle} numberOfLines={1}>{l.title}</Text>
            <Text style={styles.listRowSub}>{l.locationLine || '—'}  ·  {formatINRCompact(l.reservePrice)}</Text>
          </View>
          <TouchableOpacity onPress={() => toggleSaved.mutate({ propertyId: l.id, save: false })}>
            <Text style={styles.removeText}>✕</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function RecentTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: ids, isLoading } = useRecentlyViewedIds();
  const { data: listings, isLoading: loadingListings } = useAuctionsByIds(ids ?? []);

  if (isLoading || loadingListings) return <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />;
  if (!ids?.length) return <Text style={styles.emptyTab}>No recently viewed properties.</Text>;

  return (
    <View>
      {(listings ?? []).map((l) => (
        <TouchableOpacity key={l.id} style={styles.listRow} onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.routeKey } })}>
          <View style={{ flex: 1 }}>
            <Text style={styles.listRowTitle} numberOfLines={1}>{l.title}</Text>
            <Text style={styles.listRowSub}>{l.locationLine || '—'}  ·  {formatINRCompact(l.reservePrice)}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function RequestsTab() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { data: leads, isLoading } = useMyLeads();

  if (isLoading) return <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />;
  if (!leads?.length) return <Text style={styles.emptyTab}>No advisor requests yet.</Text>;

  const statusColor: Record<string, string> = {
    REQUEST_RECEIVED: colors.info,
    CONTACTED: colors.warning,
    IN_PROGRESS: colors.primary,
    CLOSED: colors.success,
  };

  return (
    <View>
      {leads.map((lead) => (
        <View key={lead.id} style={styles.leadCard}>
          <Text style={styles.leadTitle} numberOfLines={1}>{lead.propertyTitle ?? lead.propertyId}</Text>
          <Text style={styles.leadType}>{titleCase(lead.inquiryType)}</Text>
          <View style={styles.leadFooter}>
            <Text style={styles.leadDate}>{formatDate(lead.createdAt)}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor[lead.status] ?? colors.textSecondary }]}>
              <Text style={styles.statusText}>{titleCase(lead.status)}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  themeToggle: { position: 'absolute', right: 16, top: 52, zIndex: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guestBox: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  guestTitle: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 },
  guestText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 32 },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center', width: '100%' },
  btnSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  btnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  accountCard: { margin: 16, backgroundColor: colors.surface, borderRadius: 12, padding: 16 },
  accountHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.onPrimary, fontWeight: '700', fontSize: 20 },
  userName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  userEmail: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  editLink: { color: colors.primary, fontSize: 13 },
  editForm: { marginTop: 16, gap: 10 },
  formError: { color: colors.error, fontSize: 13, marginBottom: 8 },
  locateBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  locateText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.background, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.textPrimary, borderWidth: 1, borderColor: colors.border },
  tabBar: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: colors.surface, borderRadius: 10, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabBtnActive: { backgroundColor: colors.background, shadowColor: colors.shadow, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  tabLabel: { fontSize: 13, color: colors.textSecondary },
  tabLabelActive: { color: colors.primary, fontWeight: '700' },
  emptyTab: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: 10 },
  listRowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  listRowSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  removeText: { color: colors.error, fontSize: 18, paddingHorizontal: 8 },
  leadCard: { marginHorizontal: 16, marginBottom: 10, backgroundColor: colors.surface, borderRadius: 10, padding: 14 },
  leadTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 },
  leadType: { fontSize: 12, color: colors.textSecondary, marginBottom: 8 },
  leadFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  leadDate: { fontSize: 11, color: colors.textDisabled },
  statusBadge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { color: colors.onPrimary, fontSize: 11, fontWeight: '600' },
  aboutBtn: { marginTop: 24, marginHorizontal: 24, alignItems: 'center' },
  aboutText: { color: colors.textSecondary, fontSize: 14 },
  signOutBtn: { marginTop: 12, marginBottom: 24, marginHorizontal: 24, alignItems: 'center' },
  signOutText: { color: colors.error, fontSize: 14 },
});
