// Home screen: a compact top bar, search, type shortcuts, and the listings
// (soonest auction first) as one card under another. Pull down to refresh.
// (The website-style home page layout is saved in docs/website-layout-reference/.)
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeaturedCard } from '@/components/FeaturedCard';
import { Reveal, useRevealScroll } from '@/components/ScrollReveal';
import { StaleNotice } from '@/components/StaleNotice';
import { StatusBarScrim } from '@/components/StatusBarScrim';
import { useClosingSoon, useSiteSettings } from '@/hooks/queries';
import { colors } from '@/lib/colors';
import { missingConfig } from '@/lib/config';
import { portalList } from '@/lib/siteSettings';
import { fonts } from '@/lib/typography';
import type { TypeBucket } from '@/lib/types';

const TYPE_CHIPS: { bucket: TypeBucket; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { bucket: 'residential', label: 'Residential', icon: 'home-outline' },
  { bucket: 'commercial', label: 'Commercial', icon: 'business-outline' },
  { bucket: 'land', label: 'Land', icon: 'leaf-outline' },
  { bucket: 'industrial', label: 'Industrial', icon: 'construct-outline' },
];

const SIDE = 16;

const openListings = (params?: Record<string, string>) =>
  router.push(params ? { pathname: '/(tabs)/listings', params } : '/(tabs)/listings');

/** Open Listings with the filter sheet up. The timestamp makes a repeat tap open it again. */
const openFilters = () => openListings({ open: 'filters', at: String(Date.now()) });

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { scrollY, onScroll } = useRevealScroll();
  const closingSoon = useClosingSoon();
  const settings = useSiteSettings();
  const [refreshing, setRefreshing] = useState(false);

  const listings = closingSoon.data?.listings ?? [];

  async function onRefresh() {
    setRefreshing(true);
    await closingSoon.refetch();
    setRefreshing(false);
  }

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={insets.top}
          />
        }
      >
        {__DEV__ && missingConfig.length > 0 && (
          <View style={styles.configWarn}>
            <Text style={styles.configWarnTitle}>Dev setup incomplete</Text>
            <Text style={styles.configWarnText}>
              Missing {missingConfig.join(', ')}. Add them to .env.local, then run npx expo start -c.
            </Text>
          </View>
        )}

        {/* Top bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.logo} accessibilityRole="header">
              skand<Text style={styles.logoX}>X</Text>
            </Text>
            <Text style={styles.tagline}>Verified bank auction properties</Text>
          </View>
          <Pressable
            style={styles.avatar}
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Ionicons name="person-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {/* Search + filters */}
        <View style={styles.searchRow}>
          <Pressable style={styles.search} onPress={() => openListings()} accessibilityRole="search">
            <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
            <Text style={styles.searchText}>Search city, district or bank</Text>
          </Pressable>
          <Pressable style={styles.filterBtn} onPress={openFilters} accessibilityRole="button" accessibilityLabel="Filters">
            <Ionicons name="options-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {/* Type shortcuts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {TYPE_CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip.bucket}
              style={styles.chip}
              onPress={() => openListings({ type: chip.bucket })}
              activeOpacity={0.8}
            >
              <Ionicons name={chip.icon} size={16} color={colors.primary} />
              <Text style={styles.chipText}>{chip.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <StaleNotice source={closingSoon.data?.source} />

        {/* The listings, soonest auction first: one card under another */}
        {listings.length > 0 ? (
          <View style={styles.list}>
            {listings.map((item) => (
              <Reveal key={item.id} scrollY={scrollY}>
                <FeaturedCard
                  listing={item}
                  onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
                />
              </Reveal>
            ))}
          </View>
        ) : closingSoon.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <Text style={styles.empty}>No listings yet. Check back soon.</Text>
        )}

        {/* Statutory notice (DESIGN.md section 8) */}
        <Text style={styles.notice}>
          SKANDX does not conduct or accept live auction bids. Bids and EMD go through the bank’s official
          portals ({portalList(settings)}).
        </Text>

        {/* Room for the floating tab bar */}
        <View style={{ height: insets.bottom + 96 }} />
      </Animated.ScrollView>
      <StatusBarScrim />
    </View>
  );
}

const shadow = {
  shadowColor: colors.shadow,
  shadowOpacity: 0.06,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
} as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  configWarn: { backgroundColor: colors.errorSoft, padding: 12, margin: 12, borderRadius: 8 },
  configWarnTitle: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.error },
  configWarnText: { fontSize: 12, color: colors.error, marginTop: 4 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE },
  logo: { fontFamily: fonts.serif, fontSize: 28, color: colors.brandDeep, letterSpacing: -0.5 },
  logoX: { color: colors.accent },
  tagline: { fontSize: 12, fontFamily: fonts.sans, color: colors.textSecondary, marginTop: 1 },
  avatar: { ...shadow, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: SIDE, marginTop: 16 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    ...shadow,
  },
  searchText: { fontSize: 14, fontFamily: fonts.sans, color: colors.textTertiary },
  filterBtn: { ...shadow, width: 46, height: 46, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },

  chips: { paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: 2, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.surface,
    ...shadow,
  },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textPrimary },

  list: { gap: 16, paddingHorizontal: SIDE, paddingTop: 20 },
  loading: { marginVertical: 40 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginVertical: 32 },

  notice: { fontSize: 11, lineHeight: 16, fontFamily: fonts.sans, color: colors.textSecondary, marginHorizontal: 20, marginTop: 10 },
});
