// Listings screen: search, a filter sheet, and infinite scroll.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/ListingCard';
import { StaleNotice } from '@/components/StaleNotice';
import { colors } from '@/lib/colors';
import { useAuctionList, useFacets } from '@/hooks/queries';
import { fonts } from '@/lib/typography';
import type { AuctionFilters, TypeBucket } from '@/lib/types';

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
  const params = useLocalSearchParams<{ district?: string; type?: TypeBucket }>();
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState<Filters>(() => filtersFromRoute(params.district, params.type));
  const [filterVisible, setFilterVisible] = useState(false);

  // A home-screen shortcut (district or type) replaces the applied filters. Done during render
  // so there is no extra effect pass.
  const routeKey = `${params.district ?? ''}|${params.type ?? ''}`;
  const [seenRouteKey, setSeenRouteKey] = useState(routeKey);
  if (routeKey !== seenRouteKey) {
    setSeenRouteKey(routeKey);
    setApplied(filtersFromRoute(params.district, params.type));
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
    }),
    [q, applied, budget],
  );
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } = useAuctionList(filters);
  const { data: facets } = useFacets();

  const listings = data?.listings ?? [];
  const source = data?.source ?? null;
  const count = activeCount(applied);

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search district, bank, type…"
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

      {data?.total != null && (
        <Text style={styles.count}>{data.total} {data.total === 1 ? 'listing' : 'listings'}</Text>
      )}

      <StaleNotice source={source} />

      {isError && (
        <Text style={styles.error}>{(error as any)?.message ?? 'Failed to load listings.'}</Text>
      )}

      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ListingCard
            listing={item}
            onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
          />
        )}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          isLoading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : (
            <Text style={styles.empty}>No listings match your search.</Text>
          )
        }
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={{ margin: 16 }} /> : undefined}
        contentContainerStyle={{ paddingBottom: 24 }}
      />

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
    </SafeAreaView>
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
  // Mounted only while open, so the draft starts from the applied filters each time.
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible && (
        <FilterBody districts={districts} banks={banks} applied={applied} onClose={onClose} onApply={onApply} />
      )}
    </Modal>
  );
}

function FilterBody({ districts, banks, applied, onClose, onApply }: {
  districts: string[];
  banks: string[];
  applied: Filters;
  onClose(): void;
  onApply(next: Filters): void;
}) {
  const [draft, setDraft] = useState<Filters>(applied);
  const [showAllDistricts, setShowAllDistricts] = useState(false);

  const toggleIn = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const visibleDistricts = showAllDistricts ? districts : districts.slice(0, DISTRICTS_COLLAPSED);
  const hiddenCount = districts.length - DISTRICTS_COLLAPSED;
  const allDistricts = draft.districts.length === 0;

  return (
    <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 6 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceHover,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.textPrimary, paddingVertical: 0 },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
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
  count: { fontSize: 12, color: colors.textSecondary, marginHorizontal: 16, marginBottom: 4 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 60 },
  error: { color: colors.error, margin: 16, textAlign: 'center' },

  sheet: { flex: 1, backgroundColor: colors.background },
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
