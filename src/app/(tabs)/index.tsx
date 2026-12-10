// Home screen: search, type shortcuts, featured listings and a recommended list.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeaturedCard } from '@/components/FeaturedCard';
import { ListingCard } from '@/components/ListingCard';
import { StaleNotice } from '@/components/StaleNotice';
import { colors } from '@/lib/colors';
import { missingConfig } from '@/lib/config';
import { useClosingSoon, useStats } from '@/hooks/queries';
import { fonts } from '@/lib/typography';
import type { TypeBucket } from '@/lib/types';

const TYPE_CHIPS: { bucket: TypeBucket; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { bucket: 'residential', label: 'Residential', icon: 'home-outline' },
  { bucket: 'commercial', label: 'Commercial', icon: 'business-outline' },
  { bucket: 'land', label: 'Land', icon: 'leaf-outline' },
  { bucket: 'industrial', label: 'Industrial', icon: 'construct-outline' },
];

const openListings = (params?: Record<string, string>) =>
  router.push(params ? { pathname: '/(tabs)/listings', params } : '/(tabs)/listings');

export default function HomeScreen() {
  const { data: statsRes } = useStats();
  const { data: closingSoonRes } = useClosingSoon();

  const all = closingSoonRes?.listings ?? [];
  const featured = all.slice(0, 5);
  const recommended = all.slice(5);
  const assetsListed = statsRes?.data?.assets_listed;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={recommended}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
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
                <Text style={styles.brand}>
                  SKAND<Text style={styles.brandAccent}>X</Text>
                </Text>
                <Text style={styles.subtitle}>
                  Bank auction properties{assetsListed != null ? ` · ${assetsListed} listed` : ''}
                </Text>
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
              <Pressable style={styles.filterBtn} onPress={() => openListings()} accessibilityLabel="Filters">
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

            <StaleNotice source={closingSoonRes?.source} />

            {/* Featured */}
            {featured.length > 0 && (
              <>
                <SectionHeader title="Featured listings" onAction={() => openListings()} />
                <FlatList
                  horizontal
                  data={featured}
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.featuredRow}
                  ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
                  renderItem={({ item }) => (
                    <FeaturedCard
                      listing={item}
                      onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
                    />
                  )}
                />
              </>
            )}

            {recommended.length > 0 && <SectionHeader title="Recommended" />}
          </>
        }
        renderItem={({ item }) => (
          <ListingCard
            listing={item}
            onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
            compact
          />
        )}
        ListEmptyComponent={
          featured.length === 0 ? <Text style={styles.empty}>No listings yet. Check back soon.</Text> : undefined
        }
        ListFooterComponent={<View style={{ height: 96 }} />}
      />
    </SafeAreaView>
  );
}

function SectionHeader({ title, onAction }: { title: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onAction && (
        <TouchableOpacity onPress={onAction} hitSlop={8}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: 16 },
  configWarn: { backgroundColor: colors.errorSoft, padding: 12, margin: 12, borderRadius: 8 },
  configWarnTitle: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.error },
  configWarnText: { fontSize: 12, color: colors.error, marginTop: 4 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12 },
  brand: { fontFamily: fonts.serif, fontSize: 28, color: colors.primary, letterSpacing: -0.5 },
  brandAccent: { color: colors.accent },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginTop: 16 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.surfaceHover,
  },
  searchText: { fontSize: 14, color: colors.textTertiary },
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

  chips: { paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    marginRight: 8,
  },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textPrimary },

  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 16, marginBottom: 10 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 19, color: colors.textPrimary },
  seeAll: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.primary },
  featuredRow: { paddingHorizontal: 16, paddingBottom: 4 },

  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
