// Explore: browse by property type and by district (with live counts from the API). Each tile
// opens Search with that filter applied.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkeletonCard } from '@/components/SkeletonCard';
import { useTabBarSpace } from '@/components/TabBar';
import { titleCase } from '@/lib/format';
import { isUnknownPlace } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import type { TypeBucket } from '@/lib/types';
import { useDistricts } from '@/services';
import { ThemedText, ThemedView, useTheme } from '@/theme';

const TYPES: { bucket: TypeBucket; label: string; hint: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { bucket: 'residential', label: 'Residential', hint: 'Flats, houses, villas', icon: 'home-outline' },
  { bucket: 'commercial', label: 'Commercial', hint: 'Shops, offices', icon: 'business-outline' },
  { bucket: 'land', label: 'Land', hint: 'Plots, agricultural', icon: 'leaf-outline' },
  { bucket: 'industrial', label: 'Industrial', hint: 'Sheds, factories', icon: 'construct-outline' },
];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const { colors } = useTheme();
  const { data: districts, isLoading, isError, refetch } = useDistricts();

  return (
    <ThemedView style={styles.flex}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: space }} showsVerticalScrollIndicator={false}>
        <ThemedText style={styles.title}>Explore</ThemedText>
        <ThemedText tone="textMuted" style={styles.lead}>
          Bank auction properties by type and district. Bids are placed on each bank&apos;s own portal.
        </ThemedText>

        <View style={styles.grid}>
          {TYPES.map((t) => (
            <Pressable
              key={t.bucket}
              onPress={() => router.navigate({ pathname: '/search', params: { type: t.bucket } })}
              style={({ pressed }) => [styles.tile, { backgroundColor: colors.surface }, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${t.label}: ${t.hint}`}
            >
              <View style={[styles.tileIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name={t.icon} size={20} color={colors.accent} />
              </View>
              <ThemedText style={styles.tileLabel}>{t.label}</ThemedText>
              <ThemedText tone="textMuted" style={styles.tileHint}>
                {t.hint}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        <ThemedText style={styles.section}>Districts</ThemedText>
        {isLoading ? <SkeletonCard photoHeight={40} /> : null}
        {isError ? (
          <Pressable onPress={() => void refetch()} style={styles.row} accessibilityRole="button">
            <ThemedText tone="danger" style={styles.rowLabel}>
              Could not load districts. Tap to retry.
            </ThemedText>
          </Pressable>
        ) : null}
        {/* "Unknown" is the scraper's placeholder, not a place: those listings stay reachable through Search. */}
        {(districts ?? []).filter((d) => !isUnknownPlace(d.district)).map((d) => (
          <Pressable
            key={d.district}
            onPress={() => router.navigate({ pathname: '/search', params: { district: d.district } })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSunken }]}
            accessibilityRole="button"
            accessibilityLabel={`${titleCase(d.district)}, ${d.count} listings`}
          >
            <ThemedText style={styles.rowLabel}>{titleCase(d.district)}</ThemedText>
            <ThemedText tone="textMuted" style={styles.rowCount}>
              {d.count}
            </ThemedText>
            <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
          </Pressable>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontFamily: fonts.serif, fontSize: 30, marginHorizontal: 20 },
  lead: { fontSize: 14, fontFamily: fonts.sans, lineHeight: 20, marginHorizontal: 20, marginTop: 6, marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 },
  tile: { width: '47.5%', borderRadius: 18, padding: 16, gap: 6 },
  pressed: { transform: [{ scale: 0.98 }] },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileLabel: { fontSize: 15, fontFamily: fonts.sansSemi },
  tileHint: { fontSize: 12, fontFamily: fonts.sans },
  section: { fontFamily: fonts.serif, fontSize: 20, marginHorizontal: 20, marginTop: 28, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 14 },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: fonts.sansMedium },
  rowCount: { fontSize: 13, fontFamily: fonts.sans },
});
