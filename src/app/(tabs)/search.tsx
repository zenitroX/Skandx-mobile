// Search: free text plus filters over the auction list (formerly the Listings tab). While a new
// query loads, a thin scan line sweeps across the results (flag: searchScan); the quick filter
// sheet with a live price slider is behind the filterSheet flag, otherwise the full filter modal.
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActiveFilterChips } from '@/components/ActiveFilterChips';
import { FilterModal } from '@/components/FilterModal';
import { FilterSheet } from '@/components/FilterSheet';
import { ListingFeed } from '@/components/ListingFeed';
import { ScanLine } from '@/components/ScanLine';
import { StaleNotice } from '@/components/StaleNotice';
import { flags } from '@/lib/flags';
import { activeCount, filtersFromRoute, toAuctionFilters, type Filters } from '@/lib/searchFilters';
import { withSharedBoundary } from '@/lib/sharedTransition';
import { fonts } from '@/lib/typography';
import type { TypeBucket } from '@/lib/types';
import { useAuctionList, useFacets } from '@/services';
import { ThemedText, ThemedView, useTheme } from '@/theme';

/** Returns `value` once it has stopped changing for `ms`. */
function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

function SearchScreen() {
  const params = useLocalSearchParams<{ district?: string; type?: TypeBucket }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState<Filters>(() => filtersFromRoute(params.district, params.type));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // A shortcut from Home or Explore (district or type) replaces the filters, during render.
  const routeKey = `${params.district ?? ''}|${params.type ?? ''}`;
  const [seenRouteKey, setSeenRouteKey] = useState(routeKey);
  if (routeKey !== seenRouteKey) {
    setSeenRouteKey(routeKey);
    setApplied(filtersFromRoute(params.district, params.type));
  }

  const query = useDebounced(q, 300);
  const liveFilters = useDebounced(applied, 180);
  const apiFilters = useMemo(() => toAuctionFilters(query, liveFilters), [query, liveFilters]);
  const list = useAuctionList(apiFilters, { keepPrevious: true });
  const { data: facets } = useFacets();
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = list;
  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Searching = a new query is in flight (not just the next page).
  const searching = list.isFetching && !isFetchingNextPage;
  const count = activeCount(applied);
  const total = list.data?.total ?? null;
  // The results lag the chips during the debounce and while a query loads (the old list is kept
  // on screen). Show "Updating" instead of a count that belongs to the previous filters.
  const stale = applied !== liveFilters || q !== query || !!list.isPlaceholderData;

  const openFilters = () => (flags.filterSheet ? setSheetOpen(true) : setModalOpen(true));

  const header = (
    <View>
      <StaleNotice source={list.data?.source} />
      {stale ? (
        <ThemedText tone="textMuted" style={styles.count}>
          Updating results…
        </ThemedText>
      ) : total != null ? (
        <ThemedText tone="textMuted" style={styles.count}>
          {total} {total === 1 ? 'listing' : 'listings'}
        </ThemedText>
      ) : null}
    </View>
  );

  return (
    <ThemedView style={[styles.flex, { paddingTop: insets.top }]}>
      <View style={styles.searchRow}>
        <View style={[styles.searchBox, { backgroundColor: colors.surfaceSunken }]}>
          <Ionicons name="search-outline" size={18} color={colors.textFaint} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Search district, bank, type…"
            placeholderTextColor={colors.textFaint}
            value={q}
            onChangeText={setQ}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel="Search listings"
          />
        </View>
        <Pressable
          onPress={openFilters}
          style={[styles.filterBtn, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel={count ? `Filters, ${count} active` : 'Filters'}
        >
          <Ionicons name="options-outline" size={20} color={colors.accent} />
          {count > 0 ? (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <ThemedText tone="onAccent" style={styles.badgeText}>
                {count}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ActiveFilterChips filters={applied} onChange={setApplied} />

      <View style={styles.flex}>
        <ListingFeed
          listings={list.data?.listings ?? []}
          scope="search"
          isLoading={list.isLoading}
          errorMessage={list.isError ? ((list.error as Error | null)?.message ?? 'Failed to load listings.') : null}
          onRetry={() => void list.refetch()}
          onEndReached={onEndReached}
          isFetchingNextPage={isFetchingNextPage}
          header={header}
          emptyText="No listings match your search."
        />
        {flags.searchScan ? <SearchScan active={searching && !list.isLoading} color={colors.accent} /> : null}
      </View>

      {flags.filterSheet ? (
        <FilterSheet
          visible={sheetOpen}
          filters={applied}
          onChange={setApplied}
          onClose={() => setSheetOpen(false)}
          total={total}
          onMore={() => {
            setSheetOpen(false);
            setModalOpen(true);
          }}
        />
      ) : null}
      <FilterModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        districts={facets?.districts ?? []}
        banks={facets?.banks ?? []}
        applied={applied}
        onApply={(next) => {
          setApplied(next);
          setModalOpen(false);
        }}
      />
    </ThemedView>
  );
}

/** A scan line sweeping left to right over the results while a search is in flight. */
function SearchScan({ active, color }: { active: boolean; color: string }) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (active) {
      opacity.value = withTiming(1, { duration: 120 });
      progress.value = 0;
      progress.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, false);
    } else {
      opacity.value = withTiming(0, { duration: 220 });
      cancelAnimation(progress);
    }
  }, [active, progress, opacity]);
  const veil = useAnimatedStyle(() => ({ opacity: opacity.value * 0.35 }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veil]} />
      <ScanLine progress={progress} opacity={opacity} direction="right" color={color} glow={28} />
    </View>
  );
}

export default withSharedBoundary(SearchScreen, 'photoTransition');

const styles = StyleSheet.create({
  flex: { flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 14, borderRadius: 16 },
  input: { flex: 1, fontSize: 15, fontFamily: fonts.sans, paddingVertical: 0 },
  filterBtn: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontSize: 11, fontFamily: fonts.sansSemi },
  count: { fontSize: 12.5, fontFamily: fonts.sans, marginHorizontal: 20, marginBottom: 2 },
  veil: { backgroundColor: '#000000' },
});
