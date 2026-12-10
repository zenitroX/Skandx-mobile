// Home screen: stats tiles, district shortcuts, closing-soon listings.
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/ListingCard';
import { StaleNotice } from '@/components/StaleNotice';
import { missingConfig } from '@/lib/config';
import { fonts } from '@/lib/typography';
import { colors } from '@/lib/colors';
import { formatINRCompact } from '@/lib/format';
import { useClosingSoon, useDistricts, useStats } from '@/hooks/queries';

export default function HomeScreen() {
  const { data: statsRes } = useStats();
  const { data: closingSoonRes } = useClosingSoon();
  const { data: districts } = useDistricts();

  const stats = statsRes?.data;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        
        data={closingSoonRes?.listings ?? []}
        keyExtractor={(item) => item.id}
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
            <View style={styles.hero}>
              <Text style={styles.heroTitle}>SKANDX</Text>
              <Text style={styles.heroSub}>Bank auction properties · Tamil Nadu</Text>
            </View>

            <StaleNotice source={statsRes?.source} />

            {/* Stats row */}
            {stats && (
              <View style={styles.statsRow}>
                {stats.assets_listed != null && (
                  <StatTile label="Listed" value={String(stats.assets_listed)} />
                )}
                {stats.auctioned_asset_value != null && (
                  <StatTile label="Total value" value={formatINRCompact(stats.auctioned_asset_value)} />
                )}
                {stats.registered_buyers != null && (
                  <StatTile label="Buyers" value={String(stats.registered_buyers)} />
                )}
              </View>
            )}

            {/* District shortcuts */}
            {(districts ?? []).length > 0 && (
              <>
                <SectionHeader title="Browse by district" />
                <FlatList
                  horizontal
                  
                  data={districts ?? []}
                  keyExtractor={(d) => d.district}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.districtPill}
                      onPress={() => router.push({ pathname: '/(tabs)/listings', params: { district: item.district } })}
                    >
                      <Text style={styles.districtName}>{item.district}</Text>
                      <Text style={styles.districtCount}>{item.count}</Text>
                    </TouchableOpacity>
                  )}
                  contentContainerStyle={{ paddingHorizontal: 12 }}
                />
              </>
            )}

            {(closingSoonRes?.listings ?? []).length > 0 && (
              <>
                <SectionHeader title="Closing soon" />
                <StaleNotice source={closingSoonRes?.source} />
              </>
            )}
          </>
        }
        renderItem={({ item }) => (
          <ListingCard
            listing={item}
            onPress={() => router.push({ pathname: '/property/[id]', params: { id: item.routeKey } })}
            compact
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>No listings yet. Check back soon.</Text>}
        ListFooterComponent={<View style={{ height: 24 }} />}
        contentContainerStyle={{ paddingBottom: 16 }}
      />
    </SafeAreaView>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  configWarn: { backgroundColor: colors.errorSoft, padding: 12, margin: 12, borderRadius: 8 },
  configWarnTitle: { fontSize: 13, fontWeight: '700', color: colors.error },
  configWarnText: { fontSize: 12, color: colors.error, marginTop: 4 },
  hero: { backgroundColor: colors.primaryLight, padding: 24, paddingBottom: 20 },
  heroTitle: { fontFamily: fonts.serif, fontSize: 30, color: colors.primary, letterSpacing: -0.5 },
  heroSub: { fontSize: 13, color: colors.primary, opacity: 0.8, marginTop: 4 },
  statsRow: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 12, gap: 10 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 10, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 19, color: colors.textPrimary, marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
  districtPill: {
    backgroundColor: colors.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    alignItems: 'center',
  },
  districtName: { fontSize: 13, fontWeight: '600', color: colors.primary },
  districtCount: { fontSize: 11, color: colors.primary, opacity: 0.7 },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: 40 },
});
