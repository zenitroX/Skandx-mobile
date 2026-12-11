// Listing photos at the top of the detail screen; swipe sideways between them. The first photo
// carries the card's shared tag, so it grows out of the card on open and back into it on close.
// (Drag-down-to-close lives on the detail screen, so it also works below the photos.)
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';

import { flags } from '@/lib/flags';
import { softSpring } from '@/lib/sharedTransition';
import type { TypeBucket } from '@/lib/types';
import { useTheme } from '@/theme';
import { CategoryPlaceholder } from './CategoryPlaceholder';
import { PhotoViewer } from './PhotoViewer';
import { PHOTO_BLURHASH } from './photoPlaceholder';

export interface PhotoGalleryProps {
  images: string[];
  /** Shared tag of the card photo this screen was opened from (first photo only). */
  tag?: string;
  height: number;
  /** Status bar height, to keep the drag handle visible. */
  topInset?: number;
  /** Listing category, for the placeholder shown when there are no photos. */
  bucket?: TypeBucket;
}

export function PhotoGallery({ images, tag, height, topInset = 0, bucket }: PhotoGalleryProps) {
  const { width } = useWindowDimensions();
  const { colors, name } = useTheme();
  const [page, setPage] = useState(0);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const listRef = useRef<FlatList<string>>(null);
  const pages = images.length > 0 ? images : [''];
  const shared = flags.photoTransition && !!tag;

  return (
    <View style={{ height }}>
      <FlatList
        ref={listRef}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(uri, i) => `${i}:${uri}`}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item: uri, index }) => (
          <Animated.View
            style={{ width, height, backgroundColor: colors.surfaceSunken }}
            sharedTransitionTag={shared && index === 0 ? tag : undefined}
            sharedTransitionStyle={shared && index === 0 ? softSpring : undefined}
          >
            {uri ? (
              // Tap opens the full-screen viewer; a swipe still pages the gallery.
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setViewerAt(index)}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Photo ${index + 1} of ${images.length}. Tap to view full screen`}
              >
                <Image
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  placeholder={{ blurhash: PHOTO_BLURHASH[name] }}
                  // The first photo is already in the memory cache from the card: no fade.
                  transition={index === 0 ? 0 : 200}
                  cachePolicy="memory-disk"
                  accessible={false}
                />
              </Pressable>
            ) : bucket ? (
              // Padded down so the icon sits below the detail header drawn over the gallery.
              <CategoryPlaceholder bucket={bucket} style={{ paddingTop: topInset + 44 }} />
            ) : null}
          </Animated.View>
        )}
      />
      {flags.photoTransition ? <View style={[styles.grabber, { top: topInset + 4 }]} pointerEvents="none" /> : null}
      {viewerAt !== null ? (
        <PhotoViewer
          images={images}
          index={viewerAt}
          onClose={(p) => {
            // The gallery follows the photo the viewer closed on.
            setViewerAt(null);
            setPage(p);
            listRef.current?.scrollToIndex({ index: p, animated: false });
          }}
        />
      ) : null}
      {pages.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {pages.map((uri, i) => (
            <View key={`${i}:${uri}`} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grabber: {
    position: 'absolute',
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  dots: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotOn: { width: 16, backgroundColor: '#FFFFFF' },
});
