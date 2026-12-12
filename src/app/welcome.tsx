// First-run welcome: three swipeable slides with Skip and a round next button.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { markOnboarded } from '@/lib/onboarding';
import { fonts } from '@/lib/typography';

type IconName = keyof typeof Ionicons.glyphMap;

// Copy follows DESIGN.md section 8: plain, factual, and the bidding line stays visible.
const SLIDES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'business-outline',
    title: 'Find bank auction properties',
    body: 'Homes, plots and offices from banks across Tamil Nadu, in one place.',
  },
  {
    icon: 'document-text-outline',
    title: 'Check the facts before you decide',
    body: 'Reserve price, EMD, bid dates and the notice, taken from the source.',
  },
  {
    icon: 'chatbubbles-outline',
    title: 'Talk to an advisor',
    body: 'Ask about the next step. SKANDX does not conduct auctions or accept bids; bids go through the bank’s official portals.',
  },
];

export default function WelcomeScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  async function finish() {
    await markOnboarded();
    // The welcome is opened on top of the tabs (by the intro or the launch sequence), so going
    // back reveals them; replace is only for a stack where it is the first screen.
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/');
  }

  function goTo(i: number) {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setIndex(i);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topRow}>
        {index > 0 ? (
          <Pressable style={styles.backBtn} onPress={() => goTo(index - 1)} accessibilityRole="button" accessibilityLabel="Previous">
            <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.backBtn} />
        )}
      </View>

      <FlatList
        ref={listRef}
        style={styles.pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={SLIDES}
        keyExtractor={(item) => item.title}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.art}>
              <Ionicons name={item.icon} size={96} color={colors.primary} />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${SLIDES.length}`}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.bottomRow}>
        {isLast ? (
          <View style={styles.skipSpacer} />
        ) : (
          <TouchableOpacity onPress={finish} hitSlop={12} accessibilityRole="button">
            <Text style={styles.skip}>Skip</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.nextBtn}
          onPress={() => (isLast ? finish() : goTo(index + 1))}
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Get started' : 'Next'}
          activeOpacity={0.85}
        >
          <Ionicons name={isLast ? 'checkmark' : 'arrow-forward'} size={24} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topRow: { height: 56, paddingHorizontal: 20, justifyContent: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: 32, justifyContent: 'center', alignItems: 'center' },
  art: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  title: { fontFamily: fonts.serif, fontSize: 28, color: colors.textPrimary, textAlign: 'center', lineHeight: 34 },
  body: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 12, lineHeight: 20, maxWidth: 300 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.surfaceHover },
  dotActive: { width: 22, backgroundColor: colors.primary },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 16 },
  skip: { fontSize: 15, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  skipSpacer: { width: 40 },
  nextBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
