// Home: the collapsing SKANDX header (where the intro's logo lands), a search shortcut, type chips,
// the optional 3D hero, and auctions closing soonest as an endless list of cards.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollapsingHeader, HEADER_MAX } from '@/components/CollapsingHeader';
import { Hero3D } from '@/components/Hero3D';
import { ListingFeed } from '@/components/ListingFeed';
import { StaleNotice } from '@/components/StaleNotice';
import { missingConfig } from '@/lib/config';
import { flags } from '@/lib/flags';
import { withSharedBoundary } from '@/lib/sharedTransition';
import { fonts } from '@/lib/typography';
import type { AuctionFilters, TypeBucket } from '@/lib/types';
import { useAuctionList, useStats } from '@/services';
import { ThemedText, ThemedView, useTheme } from '@/theme';

const FEED: AuctionFilters = { sort: 'deadline_asc' };

const TYPE_CHIPS: { bucket: TypeBucket; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { bucket: 'residential', label: 'Residential', icon: 'home-outline' },
  { bucket: 'commercial', label: 'Commercial', icon: 'business-outline' },
  { bucket: 'land', label: 'Land', icon: 'leaf-outline' },
  { bucket: 'industrial', label: 'Industrial', icon: 'construct-outline' },
];

function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const { data: stats } = useStats();
  const feed = useAuctionList(FEED);
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = feed;
  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const listed = stats?.data?.assets_listed;
  const subtitle = `Bank auction properties${listed != null ? ` · ${listed} listed` : ''}`;

  const header = (
    <View>
      {__DEV__ && missingConfig.length > 0 && (
        <ThemedView bg="dangerSoft" style={styles.configWarn}>
          <ThemedText tone="danger" style={styles.configWarnText}>
            Missing {missingConfig.join(', ')}. Add them to .env.local, then run npx expo start -c.
          </ThemedText>
        </ThemedView>
      )}

      <Pressable
        onPress={() => router.navigate('/search')}
        accessibilityRole="search"
        accessibilityLabel="Search listings"
        style={[styles.search, { backgroundColor: colors.surfaceSunken }]}
      >
        <Ionicons name="search-outline" size={18} color={colors.textFaint} />
        <ThemedText tone="textFaint" style={styles.searchText}>
          Search city, district or bank
        </ThemedText>
      </Pressable>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {TYPE_CHIPS.map((chip) => (
          <Pressable
            key={chip.bucket}
            onPress={() => router.navigate({ pathname: '/search', params: { type: chip.bucket } })}
            style={[styles.chip, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
          >
            <Ionicons name={chip.icon} size={15} color={colors.accent} />
            <ThemedText style={styles.chipText}>{chip.label}</ThemedText>
          </Pressable>
        ))}
      </ScrollView>

      {flags.homeHero3D ? <Hero3D /> : null}

      <StaleNotice source={feed.data?.source} />
      <ThemedText style={styles.section}>Closing soon</ThemedText>
    </View>
  );

  return (
    <ThemedView style={styles.flex}>
      <ListingFeed
        listings={feed.data?.listings ?? []}
        scope="home"
        isLoading={feed.isLoading}
        errorMessage={feed.isError ? ((feed.error as Error | null)?.message ?? 'Could not load listings.') : null}
        onRetry={() => void feed.refetch()}
        onEndReached={onEndReached}
        isFetchingNextPage={isFetchingNextPage}
        header={header}
        onScroll={onScroll}
        paddingTop={insets.top + HEADER_MAX + 4}
      />
      <CollapsingHeader
        scrollY={scrollY}
        subtitle={subtitle}
        right={
          <Pressable
            onPress={() => router.navigate('/profile')}
            style={[styles.avatar, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Ionicons name="person-outline" size={19} color={colors.accent} />
          </Pressable>
        }
      />
    </ThemedView>
  );
}

export default withSharedBoundary(HomeScreen, ['photoTransition', 'intro']);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  configWarn: { padding: 12, marginHorizontal: 16, marginBottom: 8, borderRadius: 12 },
  configWarnText: { fontSize: 12, fontFamily: fonts.sans },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  searchText: { fontSize: 14, fontFamily: fonts.sans },
  chips: { paddingHorizontal: 16, paddingVertical: 16, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18 },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium },
  section: { fontFamily: fonts.serif, fontSize: 20, marginHorizontal: 20, marginTop: 4, marginBottom: 4 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
