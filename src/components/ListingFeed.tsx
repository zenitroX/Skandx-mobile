// A scrolling list of ListingCards shared by Home and Search: FlashList, shimmer skeletons while
// loading (never a spinner), likes wired to the watchlist, and opening the detail screen with the
// card's photo tag so the photo can grow into the gallery.
import { router } from 'expo-router';
import { useCallback, type ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ScrollHandlerProcessed } from 'react-native-reanimated';

import type { Listing } from '@/lib/listing';
import { fonts } from '@/lib/typography';
import { useLikes } from '@/services';
import { ThemedText } from '@/theme';
import { AnimatedFlashList } from './AnimatedFlashList';
import { ListingCard } from './ListingCard';
import { SkeletonCard } from './SkeletonCard';
import { useTabBarSpace } from './TabBar';

export interface ListingFeedProps {
  listings: Listing[];
  /** Screen scope for shared photo tags. */
  scope: string;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry?(): void;
  onEndReached?(): void;
  isFetchingNextPage?: boolean;
  header?: ReactElement | null;
  onScroll?: ScrollHandlerProcessed<Record<string, unknown>>;
  /** Space above the first item (e.g. under an overlaid header). */
  paddingTop?: number;
  emptyText?: string;
}

/** Opens the detail screen. The photo URL travels along so the gallery can render it on the first frame. */
export function openListing(listing: Listing, tag: string) {
  router.push({
    pathname: '/listing/[id]',
    params: { id: listing.routeKey, photo: listing.images[0] ?? '', tag },
  });
}

export function ListingFeed({
  listings,
  scope,
  isLoading,
  errorMessage,
  onRetry,
  onEndReached,
  isFetchingNextPage = false,
  header,
  onScroll,
  paddingTop = 0,
  emptyText = 'No listings yet. Check back soon.',
}: ListingFeedProps) {
  const likes = useLikes();
  const space = useTabBarSpace();
  const { setLiked } = likes;
  const onLike = useCallback((l: Listing, next: boolean) => setLiked(l.id, next), [setLiked]);

  const empty = isLoading ? (
    <View>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </View>
  ) : errorMessage ? (
    <View style={styles.message}>
      <ThemedText style={styles.messageText} tone="danger">
        {errorMessage}
      </ThemedText>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8} accessibilityRole="button">
          <ThemedText style={styles.retry} tone="accent">
            Try again
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  ) : (
    <View style={styles.message}>
      <ThemedText style={styles.messageText} tone="textMuted">
        {emptyText}
      </ThemedText>
    </View>
  );

  return (
    <AnimatedFlashList
      data={listings}
      keyExtractor={(item) => item.id}
      extraData={likes.ids}
      renderItem={({ item, index }) => (
        <ListingCard
          listing={item}
          scope={scope}
          index={index}
          onPress={openListing}
          liked={likes.isLiked(item.id)}
          onLikeChange={onLike}
        />
      )}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={header ?? null}
      ListEmptyComponent={empty}
      ListFooterComponent={isFetchingNextPage ? <SkeletonCard photoHeight={130} /> : null}
      contentContainerStyle={{ paddingTop, paddingBottom: space }}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
    />
  );
}

const styles = StyleSheet.create({
  message: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 48, gap: 12 },
  messageText: { fontSize: 14, fontFamily: fonts.sans, textAlign: 'center' },
  retry: { fontSize: 14, fontFamily: fonts.sansSemi },
});
