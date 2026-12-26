// Home screen: a pinned top bar whose search bar folds into an icon beside the profile button as
// you scroll, then type shortcuts and the listings (soonest auction first). Pull down to refresh.
// (The website-style home page layout is saved in docs/website-layout-reference/.)
import { Ionicons } from '@/components/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/ListingCard';
import { Reveal, useRevealScroll } from '@/components/ScrollReveal';
import { StaleNotice } from '@/components/StaleNotice';
import { FoldingHeader, HEADER, useFoldingHeader } from '@/components/TabHeader';
import { useClosingSoon, useSiteSettings } from '@/hooks/queries';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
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

const SIDE = HEADER.side;

const openListings = (params?: Record<string, string>) =>
  router.push(params ? { pathname: '/(tabs)/listings', params } : '/(tabs)/listings');

/** Open Listings with the filter sheet up. The timestamp makes a repeat tap open it again. */
const openFilters = () => openListings({ open: 'filters', at: String(Date.now()) });

export default function HomeScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { scrollY, onScroll } = useRevealScroll();
  const closingSoon = useClosingSoon();
  const settings = useSiteSettings();
  const [refreshing, setRefreshing] = useState(false);
  const header = useFoldingHeader();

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
        contentContainerStyle={{ paddingTop: header.expanded }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={header.expanded}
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
                <ListingCard
                  listing={item}
                  onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
                />
              </Reveal>
            ))}
          </View>
        ) : closingSoon.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <Text style={styles.empty}>
            {closingSoon.isError ? "Couldn't load listings. Pull down to try again." : 'No listings yet. Check back soon.'}
          </Text>
        )}

        {/* Statutory notice (DESIGN.md section 8) */}
        <Text style={styles.notice}>
          Skandaxis does not conduct or accept live auction bids. Bids and EMD go through the bank’s official
          portals ({portalList(settings)}).
        </Text>

        {/* Room for the floating tab bar */}
        <View style={{ height: insets.bottom + 96 }} />
      </Animated.ScrollView>

      <FoldingHeader
        layout={header}
        scrollY={scrollY}
        title={<>skanda<Text style={styles.logoX}>x</Text>is</>}
        titleStyle={styles.logo}
        onSearchPress={() => openListings()}
        onFilterPress={openFilters}
      >
        <Text style={styles.searchText} numberOfLines={1}>Search city, district or bank</Text>
      </FoldingHeader>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  configWarn: { backgroundColor: colors.errorSoft, padding: 12, margin: 12, borderRadius: 8 },
  configWarnTitle: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.error },
  configWarnText: { fontSize: 12, color: colors.error, marginTop: 4 },

  logo: { color: colors.wordmark },
  logoX: { color: colors.accent },
  searchText: { flexShrink: 1, fontSize: 14, fontFamily: fonts.sans, color: colors.textTertiary },

  chips: { paddingHorizontal: SIDE, paddingTop: HEADER.chipsTop, paddingBottom: 2, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: HEADER.chip,
    paddingHorizontal: 14,
    borderRadius: HEADER.chip / 2,
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textPrimary },

  list: { gap: 16, paddingHorizontal: SIDE, paddingTop: 20 },
  loading: { marginVertical: 40 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginVertical: 32 },

  notice: { fontSize: 11, lineHeight: 16, fontFamily: fonts.sans, color: colors.textSecondary, marginHorizontal: 20, marginTop: 10 },
});
