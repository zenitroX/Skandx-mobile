// Full-screen photo viewer, opened by tapping a photo on the listing detail screen. It starts on the
// tapped photo, swipes sideways between photos, and reports the page it closed on so the gallery
// behind it can follow.
import { Ionicons } from './Ionicons';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface PhotoViewerProps {
  images: string[];
  /** Index of the photo that was tapped. */
  index: number;
  /** Called with the photo showing when the viewer closed. */
  onClose(page: number): void;
}

export function PhotoViewer({ images, index, onClose }: PhotoViewerProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(index);
  const close = () => onClose(page);

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={close}>
      <StatusBar style="light" />
      <View style={styles.root}>
        <FlatList
          data={images}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(uri, i) => `${i}:${uri}`}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item: uri }) => (
            <View style={{ width, height }}>
              <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" cachePolicy="memory-disk" transition={150} />
            </View>
          )}
        />
        <View style={[styles.top, { top: insets.top + 8 }]} pointerEvents="box-none">
          <Pressable onPress={close} style={styles.btn} accessibilityRole="button" accessibilityLabel="Close photos">
            <Ionicons name="close" size={22} color="#FFFFFF" keepColor />
          </Pressable>
          <Text style={styles.counter}>
            {page + 1} / {images.length}
          </Text>
          {/* As wide as the close button, so the counter stays centred. */}
          <View style={styles.spacer} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  top: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  spacer: { width: 44 },
  counter: { color: '#FFFFFF', fontSize: 14, fontVariant: ['tabular-nums'] },
});
