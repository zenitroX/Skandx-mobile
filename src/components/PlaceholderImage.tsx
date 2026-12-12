import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { fonts } from '@/lib/typography';

/**
 * Shown when a listing has no real photos. Clearly labelled so buyers never
 * mistake it for an image of the actual property.
 */
export function PlaceholderImage({ size = 'card', style }: { size?: 'card' | 'full'; style?: StyleProp<ViewStyle> }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={[styles.container, size === 'full' && styles.full, style]}>
      <Ionicons name="business-outline" size={30} color={colors.textDisabled} />
      <Text style={styles.label}>No photos available</Text>
      <Text style={styles.sub}>Images will appear when the bank releases them.</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
    height: 160,
    gap: 4,
  },
  full: { height: 220, borderRadius: 8 },
  label: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.textSecondary, marginTop: 4 },
  sub: { fontSize: 11, fontFamily: fonts.sans, color: colors.textTertiary, textAlign: 'center', paddingHorizontal: 24 },
});
