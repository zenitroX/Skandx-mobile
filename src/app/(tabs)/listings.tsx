// Listings screen: search, a filter sheet, and infinite scroll.
import { Ionicons } from '@/components/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
  useWindowDimensions,
} from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/ListingCard';
import { Reveal, useRevealScroll } from '@/components/ScrollReveal';
import { StaleNotice } from '@/components/StaleNotice';
import { StatusBarScrim } from '@/components/StatusBarScrim';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { useAuctionList, useFacets } from '@/hooks/queries';
import { fonts } from '@/lib/typography';
import type { AuctionFilters, SortOption, TypeBucket } from '@/lib/types';

// The website's sort menu, mapped to the API's sort values.
const SORTS: { value: SortOption; label: string }[] = [
  { value: 'deadline_asc', label: 'Sort: Ending Soon' },
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'price_asc', label: 'Reserve: Low to High' },
  { value: 'price_desc', label: 'Reserve: High to Low' },
];

// Reserve budget presets in rupees. The API filters on reserve_price_inr.
const LAKH = 100_000;
const CRORE = 10_000_000;
const BUDGETS: { label: string; min?: number; max?: number }[] = [
  { label: 'Any budget' },
  { label: 'Under ₹10 L', max: 10 * LAKH },
  { label: '₹10 L – ₹25 L', min: 10 * LAKH, max: 25 * LAKH },
  { label: '₹25 L – ₹50 L', min: 25 * LAKH, max: 50 * LAKH },
  { label: '₹50 L – ₹1 Cr', min: 50 * LAKH, max: CRORE },
  { label: '₹1 Cr – ₹3 Cr', min: CRORE, max: 3 * CRORE },
  { label: 'Above ₹3 Cr', min: 3 * CRORE },
];

const TYPE_OPTIONS: { bucket: TypeBucket; label: string }[] = [
  { bucket: 'residential', label: 'Residential' },
  { bucket: 'commercial', label: 'Commercial' },
  { bucket: 'land', label: 'Land / Plots' },
  { bucket: 'industrial', label: 'Industrial' },
];

const DISTRICTS_COLLAPSED = 4;
/** Filter sheet open/close spring: settles quickly with almost no overshoot. */
const SHEET_SPRING = { damping: 26, stiffness: 220, mass: 1 };

interface Filters {
  districts: string[];
  types: TypeBucket[];
  banks: string[];
  budget: number; // index into BUDGETS
}

function filtersFromRoute(district?: string, type?: TypeBucket): Filters {
  return {
    districts: district ? [district] : [],
    types: type ? [type] : [],
    banks: [],
    budget: 0,
  };
}

const activeCount = (f: Filters) => f.districts.length + f.types.length + f.banks.length + (f.budget > 0 ? 1 : 0);

export default function ListingsScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { scrollY, onScroll } = useRevealScroll();
  const params = useLocalSearchParams<{ district?: string; type?: TypeBucket; open?: string; at?: string }>();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortOption>('deadline_asc');
  const [refreshing, setRefreshing] = useState(false);
  const [applied, setApplied] = useState<Filters>(() => filtersFromRoute(params.district, params.type));
  const [filterVisible, setFilterVisible] = useState(() => params.open === 'filters');

  // A home-screen shortcut either opens the filter sheet (keeping the current filters) or
  // replaces the filters with a district or type. Done during render so there is no extra
  // effect pass; `at` changes on every tap so a repeat tap still counts.
  const routeKey = `${params.district ?? ''}|${params.type ?? ''}|${params.open ?? ''}|${params.at ?? ''}`;
  const [seenRouteKey, setSeenRouteKey] = useState(routeKey);
  if (routeKey !== seenRouteKey) {
    setSeenRouteKey(routeKey);
    if (params.open === 'filters') setFilterVisible(true);
    else setApplied(filtersFromRoute(params.district, params.type));
  }

  const budget = BUDGETS[applied.budget];
  const filters: AuctionFilters = useMemo(
    () => ({
      q: q.trim() || undefined,
      district: applied.districts.length ? applied.districts : undefined,
      type: applied.types.length ? applied.types : undefined,
      bank: applied.banks.length ? applied.banks : undefined,
      min_price: budget.min,
      max_price: budget.max,
      sort,
    }),
    [q, applied, budget, sort],
  );
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error, refetch } = useAuctionList(filters);
  const { data: facets } = useFacets();

  const listings = data?.listings ?? [];
  const source = data?.source ?? null;
  const count = activeCount(applied);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  return (
    <View style={styles.safe}>
      <Animated.FlatList
        data={listings}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={insets.top}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.pageTitle} accessibilityRole="header">Listings</Text>
              {data?.total != null && (
                <Text style={styles.count}>
                  <Text style={styles.countStrong}>{data.total}</Text> {data.total === 1 ? 'property' : 'properties'}
                </Text>
              )}
            </View>

            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by city, locality, or bank…"
                  placeholderTextColor={colors.textTertiary}
                  value={q}
                  onChangeText={setQ}
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                />
              </View>
              <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterVisible(true)} accessibilityLabel="Filters">
                <Ionicons name="options-outline" size={20} color={colors.primary} />
                {count > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Sort: swipeable chips, edge to edge */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.sortScroll}
              contentContainerStyle={styles.sortRow}
              keyboardShouldPersistTaps="handled"
            >
              {SORTS.map((s) => {
                const on = s.value === sort;
                return (
                  <Pressable
                    key={s.value}
                    style={[styles.sortChip, on && styles.sortChipOn]}
                    onPress={() => setSort(s.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                  >
                    <Text style={[styles.sortChipText, on && styles.sortChipTextOn]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <StaleNotice source={source} />

            {isError && (
              <Text style={styles.error}>{(error as any)?.message ?? 'Failed to load listings.'}</Text>
            )}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        renderItem={({ item }) => (
          <Reveal scrollY={scrollY}>
            <ListingCard
              listing={item}
              onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
            />
          </Reveal>
        )}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : (
            <Text style={styles.empty}>No listings match your search.</Text>
          )
        }
        ListFooterComponent={
          <>
            {isFetchingNextPage && <ActivityIndicator color={colors.primary} style={{ margin: 16 }} />}
            {/* Room for the floating tab bar */}
            <View style={{ height: insets.bottom + 96 }} />
          </>
        }
      />
      <StatusBarScrim />

      <FilterSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        districts={facets?.districts ?? []}
        banks={facets?.banks ?? []}
        applied={applied}
        onApply={(next) => {
          setApplied(next);
          setFilterVisible(false);
        }}
      />
    </View>
  );
}

function FilterSheet({ visible, onClose, districts, banks, applied, onApply }: {
  visible: boolean;
  onClose(): void;
  districts: string[];
  banks: string[];
  applied: Filters;
  onApply(next: Filters): void;
}) {
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // How far the sheet is pushed down: 0 = open, height = off screen.
  const offset = useSharedValue(height);

  useEffect(() => {
    if (visible) offset.set(withSpring(0, SHEET_SPRING));
  }, [visible, offset]);

  // Slide the sheet away first, then let the parent unmount it.
  const dismiss = useCallback((after: () => void) => {
    offset.set(withTiming(height, { duration: 220 }, (done) => {
      if (done) scheduleOnRN(after);
    }));
  }, [offset, height]);
  const close = useCallback(() => dismiss(onClose), [dismiss, onClose]);

  // Drag the top of the sheet down to close it; a short or slow drag springs back.
  const drag = usePanGesture({
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet';
      offset.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(close);
      else offset.set(withSpring(0, SHEET_SPRING));
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [0, height], [1, 0]) }));

  // Mounted only while open, so the draft starts from the applied filters each time.
  // A sheet with rounded top corners over a dimmed screen; tapping the dimmed strip closes it.
  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={close}>
      {visible && (
        <GestureHandlerRootView style={styles.modalRoot}>
          <Animated.View style={[styles.backdrop, backdropStyle]} />
          <Pressable style={{ height: insets.top + 24 }} onPress={close} accessibilityLabel="Close filters" />
          <Animated.View style={[styles.modalRoot, sheetStyle]}>
            <FilterBody
              districts={districts}
              banks={banks}
              applied={applied}
              drag={drag}
              onClose={close}
              onApply={(next) => dismiss(() => onApply(next))}
            />
          </Animated.View>
        </GestureHandlerRootView>
      )}
    </Modal>
  );
}

function FilterBody({ districts, banks, applied, drag, onClose, onApply }: {
  districts: string[];
  banks: string[];
  applied: Filters;
  drag: ReturnType<typeof usePanGesture>;
  onClose(): void;
  onApply(next: Filters): void;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const [draft, setDraft] = useState<Filters>(applied);
  const [showAllDistricts, setShowAllDistricts] = useState(false);

  const toggleIn = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const visibleDistricts = showAllDistricts ? districts : districts.slice(0, DISTRICTS_COLLAPSED);
  const hiddenCount = districts.length - DISTRICTS_COLLAPSED;
  const allDistricts = draft.districts.length === 0;

  return (
    <SafeAreaView style={styles.sheet} edges={['bottom']}>
      {/* The handle and title row are the drag area for closing */}
      <GestureDetector gesture={drag}>
        <View>
          <View style={styles.grabber} />
          <View style={styles.sheetHeader}>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close filters">
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.sheetTitle}>Filters</Text>
            <Pressable onPress={() => setDraft(filtersFromRoute())} hitSlop={10} style={styles.resetRow}>
              <Ionicons name="refresh-outline" size={15} color={colors.textSecondary} />
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
          </View>
        </View>
      </GestureDetector>

      <ScrollView contentContainerStyle={styles.sheetBody}>
        <Text style={styles.section}>CITY / DISTRICT</Text>
        <View style={styles.grid}>
          <Checkbox label="All districts" checked={allDistricts} onPress={() => setDraft({ ...draft, districts: [] })} />
          {visibleDistricts.map((d) => (
            <Checkbox
              key={d}
              label={d}
              checked={draft.districts.includes(d)}
              onPress={() => setDraft({ ...draft, districts: toggleIn(draft.districts, d) })}
            />
          ))}
        </View>
        {hiddenCount > 0 && (
          <Pressable onPress={() => setShowAllDistricts((v) => !v)} style={styles.showMore} hitSlop={8}>
            <Text style={styles.showMoreText}>{showAllDistricts ? 'Show less' : `Show more (+${hiddenCount})`}</Text>
          </Pressable>
        )}

        <Text style={[styles.section, styles.sectionGap]}>RESERVE BUDGET</Text>
        <View style={styles.budgetHeader}>
          <Text style={styles.budgetLabel}>Budget</Text>
          <Text style={styles.budgetValue}>{BUDGETS[draft.budget].label}</Text>
        </View>
        <View style={styles.budgetGrid}>
          {BUDGETS.map((b, i) => {
            const on = draft.budget === i;
            return (
              <Pressable key={b.label} style={[styles.budgetChip, on && styles.budgetChipOn]} onPress={() => setDraft({ ...draft, budget: i })}>
                <Text style={[styles.budgetChipText, on && styles.budgetChipTextOn]}>{b.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.section, styles.sectionGap]}>PROPERTY TYPE</Text>
        <View style={styles.grid}>
          {TYPE_OPTIONS.map((t) => (
            <Checkbox
              key={t.bucket}
              label={t.label}
              checked={draft.types.includes(t.bucket)}
              onPress={() => setDraft({ ...draft, types: toggleIn(draft.types, t.bucket) })}
            />
          ))}
        </View>

        <Text style={[styles.section, styles.sectionGap]}>AUTHORIZING BANK</Text>
        <View style={styles.list}>
          {banks.map((b) => (
            <Checkbox
              key={b}
              label={b}
              checked={draft.banks.includes(b)}
              onPress={() => setDraft({ ...draft, banks: toggleIn(draft.banks, b) })}
              wide
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.sheetFooter}>
        <TouchableOpacity style={styles.applyBtn} onPress={() => onApply(draft)} activeOpacity={0.85}>
          <Text style={styles.applyText}>Show results</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Checkbox({ label, checked, onPress, wide = false }: {
  label: string;
  checked: boolean;
  onPress(): void;
  wide?: boolean;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.check, wide ? styles.checkWide : styles.checkHalf]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked && <Ionicons name="checkmark" size={13} color={colors.onPrimary} />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  pageTitle: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 33, letterSpacing: -0.4, color: colors.textPrimary },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  countStrong: { fontFamily: fonts.sansBold, color: colors.textPrimary },
  // Edge to edge: the scroll view cancels the list's 16px side padding.
  sortScroll: { marginHorizontal: -16, flexGrow: 0 },
  sortRow: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  sortChip: { height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', backgroundColor: colors.surface },
  sortChipOn: { backgroundColor: colors.primary },
  sortChipText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textPrimary },
  sortChipTextOn: { fontFamily: fonts.sansSemi, color: colors.onPrimary },
  searchInput: { flex: 1, fontSize: 14, color: colors.textPrimary, paddingVertical: 0 },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: colors.onPrimary, fontSize: 11, fontFamily: fonts.sansSemi },
  count: { fontSize: 13, fontFamily: fonts.sans, color: colors.textSecondary },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 60 },
  error: { color: colors.error, margin: 16, textAlign: 'center' },

  modalRoot: { flex: 1 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: 10, backgroundColor: colors.textDisabled },
  sheet: { flex: 1, backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
  sheetTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.textPrimary },
  resetRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  resetText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  sheetBody: { paddingHorizontal: 20, paddingBottom: 16 },
  section: { fontSize: 12, fontFamily: fonts.sansSemi, color: colors.textSecondary, letterSpacing: 0.5, marginBottom: 10 },
  sectionGap: { marginTop: 22 },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  list: { gap: 2 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkHalf: { width: '50%', paddingRight: 8 },
  checkWide: { width: '100%' },
  checkLabel: { flexShrink: 1, fontSize: 14, color: colors.textPrimary, fontFamily: fonts.sans },
  box: {
    width: 18,
    height: 18,
    borderRadius: 4,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary },
  showMore: { marginTop: 2 },
  showMoreText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.primary },

  budgetHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  budgetLabel: { fontSize: 14, color: colors.textSecondary },
  budgetValue: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  budgetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  budgetChip: {
    width: '48%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  budgetChipOn: { backgroundColor: colors.primaryLight },
  budgetChipText: { fontSize: 13, color: colors.textSecondary },
  budgetChipTextOn: { color: colors.primary, fontFamily: fonts.sansSemi },

  sheetFooter: { paddingHorizontal: 20, paddingVertical: 14 },
  applyBtn: { height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: colors.onPrimary, fontSize: 15, fontFamily: fonts.sansSemi },
});
