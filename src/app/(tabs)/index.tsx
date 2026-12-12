// Home screen: a pinned top bar whose search bar folds into an icon beside the profile button as
// you scroll, then type shortcuts and the listings (soonest auction first). Pull down to refresh.
// (The website-style home page layout is saved in docs/website-layout-reference/.)
import { Ionicons } from '@/components/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View,
  useWindowDimensions,
} from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/ListingCard';
import { Reveal, useRevealScroll } from '@/components/ScrollReveal';
import { StaleNotice } from '@/components/StaleNotice';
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

const SIDE = 16;
const AVATAR = 42;
const SEARCH_H = 46;
const SEARCH_GAP = 16;
/** Scroll distance over which the search bar folds into an icon beside the profile button. */
const COLLAPSE = SEARCH_GAP + SEARCH_H;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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
  const { width } = useWindowDimensions();
  const [barH, setBarH] = useState(54); // top bar height, measured on layout

  const top = insets.top + 8;
  const expanded = top + barH + COLLAPSE;
  const fullW = width - 2 * SIDE - SEARCH_H - 10;

  const headerStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, COLLAPSE], [expanded, top + barH + 8], Extrapolation.CLAMP),
  }));
  // The search bar shrinks to a circle and slides up beside the profile button.
  const searchStyle = useAnimatedStyle(() => {
    const p = interpolate(scrollY.value, [0, COLLAPSE], [0, 1], Extrapolation.CLAMP);
    return {
      top: interpolate(p, [0, 1], [top + barH + SEARCH_GAP, top + (barH - AVATAR) / 2]),
      right: interpolate(p, [0, 1], [SIDE + SEARCH_H + 10, SIDE + AVATAR + 10]),
      width: interpolate(p, [0, 1], [fullW, AVATAR]),
      height: interpolate(p, [0, 1], [SEARCH_H, AVATAR]),
      borderRadius: interpolate(p, [0, 1], [14, AVATAR / 2]),
      paddingHorizontal: interpolate(p, [0, 1], [14, (AVATAR - 18) / 2]),
    };
  });
  // The placeholder text and the filter button go first, before the bar is too narrow for them.
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, COLLAPSE * 0.4], [1, 0], Extrapolation.CLAMP),
  }));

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
        contentContainerStyle={{ paddingTop: expanded }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={expanded}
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

      {/* Pinned header, drawn over the list. It also covers the status bar. */}
      <Animated.View style={[styles.header, { paddingTop: top }, headerStyle]}>
        <View style={styles.topBar} onLayout={(e) => setBarH(e.nativeEvent.layout.height)}>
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

        <AnimatedPressable
          style={[styles.search, searchStyle]}
          onPress={() => openListings()}
          accessibilityRole="search"
          accessibilityLabel="Search city, district or bank"
        >
          <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
          <Animated.Text style={[styles.searchText, fadeStyle]} numberOfLines={1}>
            Search city, district or bank
          </Animated.Text>
        </AnimatedPressable>
        <AnimatedPressable
          style={[styles.filterBtn, { top: top + barH + SEARCH_GAP }, fadeStyle]}
          onPress={openFilters}
          accessibilityRole="button"
          accessibilityLabel="Filters"
        >
          <Ionicons name="options-outline" size={20} color={colors.primary} />
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  configWarn: { backgroundColor: colors.errorSoft, padding: 12, margin: 12, borderRadius: 8 },
  configWarnTitle: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.error },
  configWarnText: { fontSize: 12, color: colors.error, marginTop: 4 },

  header: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', backgroundColor: colors.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE },
  logo: { fontFamily: fonts.serif, fontSize: 28, color: colors.wordmark, letterSpacing: -0.5 },
  logoX: { color: colors.accent },
  tagline: { fontSize: 12, fontFamily: fonts.sans, color: colors.textSecondary, marginTop: 1 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },

  // Position and size of the search bar are animated (searchStyle); these are the fixed parts.
  search: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  searchText: { flexShrink: 1, fontSize: 14, fontFamily: fonts.sans, color: colors.textTertiary },
  filterBtn: {
    position: 'absolute',
    right: SIDE,
    width: SEARCH_H,
    height: SEARCH_H,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chips: { paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: 2, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textPrimary },

  list: { gap: 16, paddingHorizontal: SIDE, paddingTop: 20 },
  loading: { marginVertical: 40 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginVertical: 32 },

  notice: { fontSize: 11, lineHeight: 16, fontFamily: fonts.sans, color: colors.textSecondary, marginHorizontal: 20, marginTop: 10 },
});
