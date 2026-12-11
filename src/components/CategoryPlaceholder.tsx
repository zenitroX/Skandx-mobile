// Shown where a listing has no real photos (card and detail gallery): the category icon on a soft
// accent tint with a "Photos pending" pill, so it is clearly not a picture of the property.
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { TypeBucket } from '@/lib/types';
import { fonts } from '@/lib/typography';
import { ThemedText, useTheme } from '@/theme';

/** Same icons as the Home type chips. */
const TYPE_ICONS: Record<TypeBucket, keyof typeof Ionicons.glyphMap> = {
  residential: 'home-outline',
  commercial: 'business-outline',
  land: 'leaf-outline',
  industrial: 'construct-outline',
};

export interface CategoryPlaceholderProps {
  bucket: TypeBucket;
  /** Extra padding etc., e.g. to keep the icon clear of a header drawn over it. */
  style?: StyleProp<ViewStyle>;
}

export function CategoryPlaceholder({ bucket, style }: CategoryPlaceholderProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.accentSoft }, style]}>
      <Ionicons name={TYPE_ICONS[bucket]} size={28} color={colors.accent} />
      <View style={[styles.pill, { backgroundColor: colors.surface }]}>
        <ThemedText style={styles.pillText} tone="textMuted">
          Photos pending
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 11, fontFamily: fonts.sansSemi },
});
