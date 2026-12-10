// Listings screen with search bar, filter sheet and infinite scroll.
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
import type { AuctionFilters, TypeBucket } from '@/lib/types';

export default function ListingsScreen() {
  const params = useLocalSearchParams<{ district?: string; type?: TypeBucket }>();
  const [q, setQ] = useState('');
  const [district, setDistrict] = useState<string[]>(params.district ? [params.district] : []);
  const [filterVisible, setFilterVisible] = useState(false);

  // Adjust state during render when the route param changes (React-recommended
  // alternative to syncing it in an effect).
  const [routeDistrict, setRouteDistrict] = useState(params.district);
  if (params.district !== routeDistrict) {
    setRouteDistrict(params.district);
    if (params.district) setDistrict([params.district]);
  }

  // A type shortcut from the home screen filters by that bucket.
  const routeType = params.type;
  const filters: AuctionFilters = useMemo(
    () => ({
      q: q.trim() || undefined,
      district: district.length ? district : undefined,
      type: routeType ? [routeType] : undefined,
    }),
    [q, district, routeType],
  );
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } = useAuctionList(filters);
  const { data: facets } = useFacets();

  const listings = data?.listings ?? [];
  const source = data?.source ?? null;

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Search + filter row */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search district, bank, type…"
          placeholderTextColor={colors.textDisabled}
          value={q}
          onChangeText={setQ}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterVisible(true)}>
          <Text style={styles.filterBtnText}>{district.length ? `Filters (${district.length})` : 'Filters'}</Text>
        </TouchableOpacity>
      </View>

      {/* Result count */}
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

      {/* District filter modal */}
      <FilterModal
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        districts={facets?.districts ?? []}
        selectedDistricts={district}
        onApply={(d) => { setDistrict(d); setFilterVisible(false); }}
      />
    </SafeAreaView>
  );
}

function FilterModal({ visible, onClose, districts, selectedDistricts, onApply }: {
  visible: boolean; onClose(): void;
  districts: string[]; selectedDistricts: string[];
  onApply(districts: string[]): void;
}) {
  // The body mounts only while the modal is open, so its selection state starts
  // from the current filter every time it opens (no setState-in-effect sync).
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible && (
        <FilterBody
          onClose={onClose}
          districts={districts}
          selectedDistricts={selectedDistricts}
          onApply={onApply}
        />
      )}
    </Modal>
  );
}

function FilterBody({ onClose, districts, selectedDistricts, onApply }: {
  onClose(): void;
  districts: string[]; selectedDistricts: string[];
  onApply(districts: string[]): void;
}) {
  const [sel, setSel] = useState<string[]>(selectedDistricts);
  const toggle = (d: string) => setSel((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);

  return (
    <SafeAreaView style={styles.modal} edges={['top', 'bottom']}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}><Text style={styles.modalCancel}>Cancel</Text></TouchableOpacity>
          <Text style={styles.modalTitle}>Filters</Text>
          <TouchableOpacity onPress={() => setSel([])}><Text style={styles.modalReset}>Clear</Text></TouchableOpacity>
        </View>
        <Text style={styles.modalSection}>District</Text>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}>
          {districts.map((d) => (
            <Pressable key={d} style={[styles.filterRow, sel.includes(d) && styles.filterRowSel]} onPress={() => toggle(d)}>
              <Text style={[styles.filterRowText, sel.includes(d) && styles.filterRowTextSel]}>{d}</Text>
              {sel.includes(d) && <Text style={{ color: colors.primary }}>✓</Text>}
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.modalFooter}>
          <TouchableOpacity style={styles.applyBtn} onPress={() => onApply(sel)}>
            <Text style={styles.applyBtnText}>Show results</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  searchRow: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 10, gap: 8 },
  searchInput: { flex: 1, backgroundColor: colors.surface, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.textPrimary },
  filterBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center' },
  filterBtnText: { color: colors.onPrimary, fontSize: 13, fontWeight: '600' },
  count: { fontSize: 12, color: colors.textSecondary, marginHorizontal: 16, marginBottom: 4 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 60 },
  error: { color: colors.error, margin: 16, textAlign: 'center' },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  modalCancel: { fontSize: 14, color: colors.textSecondary },
  modalReset: { fontSize: 14, color: colors.error },
  modalSection: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginHorizontal: 16, marginTop: 12, marginBottom: 8 },
  filterRow: { paddingVertical: 12, paddingHorizontal: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, flexDirection: 'row', justifyContent: 'space-between' },
  filterRowSel: { backgroundColor: colors.primaryLight },
  filterRowText: { fontSize: 14, color: colors.textPrimary },
  filterRowTextSel: { color: colors.primary, fontWeight: '600' },
  modalFooter: { padding: 16, borderTopWidth: 1, borderColor: colors.border },
  applyBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  applyBtnText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
});
